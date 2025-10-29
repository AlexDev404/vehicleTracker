/*
 * Town Management Component
 * 
 * Admin interface for managing towns in the bus route notification system.
 * Features:
 * - Interactive map for placing towns with coordinates
 * - Drag-and-drop sequence ordering
 * - Add/edit/disable town functionality
 * - CRUD operations with validation
 * 
 * USAGE: Add to AdminPanel.js as a new tab
 */

import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import axios from 'axios';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { API } from '../../utils/config';

// Custom marker icon for towns
const townMarkerIcon = {
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
};

const TownManagement = () => {
  const [towns, setTowns] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [routeNames, setRouteNames] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isAddingTown, setIsAddingTown] = useState(false);
  const [editingTown, setEditingTown] = useState(null);
  const [mapCenter, setMapCenter] = useState([17.5059, -88.1966]); // Belize City
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('sequence_number');
  const [filterActive, setFilterActive] = useState('all');
  const [selectedTowns, setSelectedTowns] = useState(new Set());
  const [showBulkAssignment, setShowBulkAssignment] = useState(false);
  const [bulkRouteAssignment, setBulkRouteAssignment] = useState('');
  const [townMappings, setTownMappings] = useState({});
  const [loadingMappings, setLoadingMappings] = useState(false);
  const [regeneratingMappings, setRegeneratingMappings] = useState(false);
  const [availableRoutePoints, setAvailableRoutePoints] = useState([]);
  const [selectedRoutePointId, setSelectedRoutePointId] = useState('');
  const [loadingRoutePoints, setLoadingRoutePoints] = useState(false);
  const mapRef = useRef(null);

  const [townForm, setTownForm] = useState({
    name: '',
    route_name: '',
    coordinates: { lat: 0, lng: 0 },
    sequence_number: 0,
    is_active: true
  });

  // Load initial data on component mount
  useEffect(() => {
    loadInitialData();
  }, []);

  // Reload towns when filters change
  useEffect(() => {
    if (selectedRoute) {
      loadRouteTowns(selectedRoute);
    } else {
      loadTowns();
    }
  }, [sortBy, filterActive, searchQuery, selectedRoute]);

  // Load mappings when towns change
  useEffect(() => {
    if (towns.length > 0) {
      loadTownMappings(towns);
    }
  }, [towns]);

  // Load route points when route_name changes in form
  useEffect(() => {
    if (townForm.route_name) {
      loadRoutePoints(townForm.route_name);
    }
  }, [townForm.route_name]);

  const loadTowns = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (filterActive !== 'all') {
        params.append('is_active', filterActive === 'active');
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      params.append('sort_by', sortBy);
      params.append('order', 'asc');

      const response = await axios.get(`${API}/admin/towns?${params}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      setTowns(response.data);
      setError('');
    } catch (error) {
      console.error('Error loading towns:', error);
      setError('Failed to load towns');
    } finally {
      setLoading(false);
    }
  };

  const loadInitialData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadTowns(),
        loadRoutes(),
        loadRouteNames()
      ]);
    } catch (error) {
      console.error('Error loading initial data:', error);
      setError('Failed to load initial data');
    } finally {
      setLoading(false);
    }
  };

  const loadRoutes = async () => {
    try {
      const response = await axios.get(`${API}/admin/towns/routes`);
      setRoutes(response.data);
    } catch (error) {
      console.error('Error loading routes:', error);
    }
  };

  const loadRouteNames = async () => {
    try {
      const response = await axios.get(`${API}/admin/towns/routes/names`);
      setRouteNames(response.data.route_names || []);
    } catch (error) {
      console.error('Error loading route names:', error);
    }
  };

  const loadRouteTowns = async (routeName) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();

      if (filterActive !== 'all') {
        params.append('is_active', filterActive === 'active');
      }

      const response = await axios.get(`${API}/admin/towns/routes/${routeName}/towns?${params}`);
      setTowns(response.data);
      setError('');
    } catch (error) {
      console.error('Error loading route towns:', error);
      setError('Failed to load route towns');
    } finally {
      setLoading(false);
    }
  };

  const loadTownMappings = async (townsToLoad) => {
    try {
      setLoadingMappings(true);
      const mappingsMap = {};

      // Fetch mappings for all towns
      await Promise.all(
        townsToLoad.map(async (town) => {
          try {
            const response = await axios.get(`${API}/admin/towns/${town.id}/mapping`, {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
              }
            });
            mappingsMap[town.id] = response.data;
          } catch (error) {
            console.error(`Error loading mapping for town ${town.id}:`, error);
            mappingsMap[town.id] = { mapped: false };
          }
        })
      );

      setTownMappings(mappingsMap);
    } catch (error) {
      console.error('Error loading town mappings:', error);
    } finally {
      setLoadingMappings(false);
    }
  };

  const loadRoutePoints = async (routeName) => {
    if (!routeName) {
      setAvailableRoutePoints([]);
      return;
    }

    try {
      setLoadingRoutePoints(true);

      // First, get the route_id for the route name
      const routesResponse = await axios.get(`${API}/admin/route-definitions/`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      // Handle name variations: "Western" → "West", etc.
      const normalizedName = routeName.replace('ern', '');  // "Western" → "West", "Northern" → "North"

      let route = routesResponse.data.find(r => r.name === routeName);

      // Try normalized name if exact match fails
      if (!route) {
        route = routesResponse.data.find(r => r.name === normalizedName);
      }

      if (!route) {
        console.warn(`No route definition found for route name: ${routeName} (also tried: ${normalizedName})`);
        setAvailableRoutePoints([]);
        return;
      }

      // Now get route points for this route
      const response = await axios.get(`${API}/route-points?route_id=${route.id}&is_active=true`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      setAvailableRoutePoints(response.data || []);
    } catch (error) {
      console.error('Error loading route points:', error);
      setAvailableRoutePoints([]);
    } finally {
      setLoadingRoutePoints(false);
    }
  };

  const handleRegenerateMappings = async () => {
    if (!window.confirm('Regenerate all town-route-point mappings? This will recalculate the nearest route point for each town.')) {
      return;
    }

    try {
      setRegeneratingMappings(true);
      const response = await axios.post(
        `${API}/admin/towns/mappings/regenerate`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        }
      );

      setSuccess(response.data.message + ` (${response.data.new_mappings} new, ${response.data.updated_mappings} updated)`);

      // Reload mappings after regeneration
      await loadTownMappings(towns);
    } catch (error) {
      console.error('Error regenerating mappings:', error);
      setError(error.response?.data?.detail || 'Failed to regenerate mappings');
    } finally {
      setRegeneratingMappings(false);
    }
  };

  const handleMapClick = (e) => {
    if (isAddingTown || editingTown) {
      const { lat, lng } = e.latlng;
      setSelectedLocation({ lat, lng });
      setTownForm(prev => ({
        ...prev,
        coordinates: { lat, lng }
      }));
    }
  };

  const handleAddTown = () => {
    setIsAddingTown(true);
    setEditingTown(null);
    setSelectedLocation(null);
    setSelectedRoutePointId('');
    setTownForm({
      name: '',
      route_name: selectedRoute || '',
      coordinates: { lat: mapCenter[0], lng: mapCenter[1] },
      sequence_number: towns.length + 1,
      is_active: true
    });
  };

  const handleEditTown = async (town) => {
    setEditingTown(town);
    setIsAddingTown(false);
    setSelectedLocation(town.coordinates);
    setTownForm({
      name: town.name,
      route_name: town.route_name || '',
      coordinates: town.coordinates,
      sequence_number: town.sequence_number,
      is_active: town.is_active
    });
    setMapCenter([town.coordinates.lat, town.coordinates.lng]);

    // Load current mapping if exists
    if (townMappings[town.id] && townMappings[town.id].mapped) {
      setSelectedRoutePointId(townMappings[town.id].mapping.route_point_id || '');
    } else {
      setSelectedRoutePointId('');
    }
  };

  const handleSaveTown = async () => {
    try {
      setLoading(true);

      if (!townForm.name.trim()) {
        setError('Town name is required');
        return;
      }

      if (!townForm.route_name.trim()) {
        setError('Route name is required');
        return;
      }

      if (!selectedLocation) {
        setError('Please select a location on the map');
        return;
      }

      const townData = {
        ...townForm,
        coordinates: selectedLocation
      };

      let savedTownId = null;

      if (editingTown) {
        // Update existing town
        await axios.put(`${API}/admin/towns/${editingTown.id}`, townData, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        });
        savedTownId = editingTown.id;

        // Save manual route point mapping if selected
        if (selectedRoutePointId) {
          try {
            await axios.post(
              `${API}/admin/towns/${editingTown.id}/mapping?route_point_id=${selectedRoutePointId}`,
              {},
              {
                headers: {
                  'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
                }
              }
            );
            setSuccess('Town and route point mapping updated successfully');
          } catch (mappingError) {
            console.error('Error saving route point mapping:', mappingError);
            setSuccess('Town updated, but mapping assignment failed');
          }
        } else {
          setSuccess('Town updated successfully');
        }
      } else {
        // Create new town
        const response = await axios.post(`${API}/admin/towns/`, townData, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        });
        savedTownId = response.data.id;
        setSuccess('Town created successfully');
      }

      setIsAddingTown(false);
      setEditingTown(null);
      setSelectedLocation(null);
      setSelectedRoutePointId('');
      await loadTowns();

    } catch (error) {
      console.error('Error saving town:', error);
      setError(error.response?.data?.detail || 'Failed to save town');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTown = async (townId, townName) => {
    if (!window.confirm(`Are you sure you want to delete "${townName}"?`)) {
      return;
    }

    try {
      setLoading(true);
      await axios.delete(`${API}/admin/towns/${townId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setSuccess('Town deleted successfully');
      await loadTowns();
    } catch (error) {
      console.error('Error deleting town:', error);
      setError(error.response?.data?.detail || 'Failed to delete town');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (town) => {
    try {
      setLoading(true);
      await axios.put(`${API}/admin/towns/${town.id}`, {
        is_active: !town.is_active
      }, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setSuccess(`Town ${town.is_active ? 'disabled' : 'enabled'} successfully`);
      await loadTowns();
    } catch (error) {
      console.error('Error toggling town status:', error);
      setError('Failed to toggle town status');
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = async (result) => {
    if (!result.destination) return;

    const items = Array.from(towns);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    // Update sequence numbers
    const updates = items.map((town, index) => ({
      town_id: town.id,
      sequence_number: index + 1
    }));

    try {
      setLoading(true);
      await axios.post(`${API}/admin/towns/reorder`, {
        town_sequence_updates: updates
      }, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setSuccess('Town sequence updated successfully');
      await loadTowns();
    } catch (error) {
      console.error('Error reordering towns:', error);
      setError('Failed to reorder towns');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setIsAddingTown(false);
    setEditingTown(null);
    setSelectedLocation(null);
    setTownForm({
      name: '',
      route_name: '',
      coordinates: { lat: 0, lng: 0 },
      sequence_number: 0,
      is_active: true
    });
  };

  const handleTownSelection = (townId, checked) => {
    setSelectedTowns(prev => {
      const newSelection = new Set(prev);
      if (checked) {
        newSelection.add(townId);
      } else {
        newSelection.delete(townId);
      }
      return newSelection;
    });
  };

  const handleSelectAllTowns = (checked) => {
    if (checked) {
      setSelectedTowns(new Set(towns.map(town => town.id)));
    } else {
      setSelectedTowns(new Set());
    }
  };

  const handleBulkRouteAssignment = async () => {
    if (selectedTowns.size === 0) {
      setError('No towns selected for bulk assignment');
      return;
    }

    if (!bulkRouteAssignment.trim()) {
      setError('Please enter a route name');
      return;
    }

    try {
      setLoading(true);
      
      const response = await axios.post(
        `${API}/admin/towns/bulk-assign-route-with-auto-resolve?auto_resolve_conflicts=true`,
        {
          town_ids: Array.from(selectedTowns),
          new_route_name: bulkRouteAssignment.trim()
        },
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        }
      );

      setSuccess(
        `${response.data.message}. ${response.data.total_conflicts_resolved > 0 ? `Resolved ${response.data.total_conflicts_resolved} sequence conflicts.` : ''}`
      );
      setSelectedTowns(new Set());
      setBulkRouteAssignment('');
      setShowBulkAssignment(false);
      await loadTowns();
      await loadRouteNames();
    } catch (error) {
      console.error('Error in bulk route assignment:', error);
      setError(error.response?.data?.detail || 'Failed to assign route to selected towns');
    } finally {
      setLoading(false);
    }
  };

  const handleInsertTownWithSequenceHandling = async (insertPosition) => {
    try {
      setLoading(true);
      
      if (!townForm.name.trim()) {
        setError('Town name is required');
        return;
      }

      if (!townForm.route_name.trim()) {
        setError('Route name is required');
        return;
      }

      if (!selectedLocation) {
        setError('Please select a location on the map');
        return;
      }

      const townData = {
        ...townForm,
        coordinates: selectedLocation
      };

      const params = new URLSearchParams();
      if (insertPosition !== undefined) {
        params.append('insert_position', insertPosition);
      }

      const response = await axios.post(
        `${API}/admin/towns/insert-with-sequence-handling?${params}`,
        townData,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        }
      );

      setSuccess(
        `${response.data.message}${response.data.sequence_conflicts_resolved ? ' (Resolved sequence conflicts)' : ''}`
      );
      setIsAddingTown(false);
      setSelectedLocation(null);
      await loadTowns();
      
    } catch (error) {
      console.error('Error creating town with sequence handling:', error);
      setError(error.response?.data?.detail || 'Failed to create town');
    } finally {
      setLoading(false);
    }
  };

  const MapClickHandler = () => {
    useMapEvents({
      click: handleMapClick
    });
    return null;
  };

  return (
    <div className="town-management p-6 max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row gap-6">
        
        {/* Left Panel - Controls and Town List */}
        <div className="lg:w-1/2">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Town Management</h2>
              <div className="flex space-x-3">
                <button
                  onClick={handleRegenerateMappings}
                  disabled={regeneratingMappings || loading}
                  className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 disabled:opacity-50 transition-colors flex items-center"
                  title="Regenerate route point mappings for all towns"
                >
                  {regeneratingMappings ? '⏳ Regenerating...' : '🔄 Regenerate Mappings'}
                </button>
                {selectedTowns.size > 0 && (
                  <button
                    onClick={() => setShowBulkAssignment(true)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors flex items-center"
                  >
                    📋 Assign Route ({selectedTowns.size})
                  </button>
                )}
                <button
                  onClick={handleAddTown}
                  disabled={loading || isAddingTown || editingTown}
                  className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  + Add Town
                </button>
              </div>
            </div>

            {/* Search and Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <input
                type="text"
                placeholder="Search towns..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              
              <select
                value={selectedRoute}
                onChange={(e) => setSelectedRoute(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Routes</option>
                {routeNames.map(routeName => (
                  <option key={routeName} value={routeName}>
                    {routeName}
                  </option>
                ))}
              </select>
              
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="sequence_number">Sort by Sequence</option>
                <option value="name">Sort by Name</option>
                <option value="created_at">Sort by Created Date</option>
              </select>

              <select
                value={filterActive}
                onChange={(e) => setFilterActive(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Towns</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>

            {/* Status Messages */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}
            
            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
                {success}
              </div>
            )}

            {/* Add/Edit Town Form */}
            {(isAddingTown || editingTown) && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="text-lg font-semibold text-blue-800 mb-4">
                  {editingTown ? 'Edit Town' : 'Add New Town'}
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Town Name *
                    </label>
                    <input
                      type="text"
                      value={townForm.name}
                      onChange={(e) => setTownForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter town name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Route Name *
                    </label>
                    <div className="flex space-x-2">
                      <select
                        value={townForm.route_name}
                        onChange={(e) => setTownForm(prev => ({ ...prev, route_name: e.target.value }))}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select existing route...</option>
                        {routeNames.map(routeName => (
                          <option key={routeName} value={routeName}>
                            {routeName}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={townForm.route_name}
                        onChange={(e) => setTownForm(prev => ({ ...prev, route_name: e.target.value }))}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Or enter new route name"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Select from existing routes or enter a new route name
                    </p>
                  </div>

                  {/* Route Point Selector - Manual Mapping */}
                  {editingTown && townForm.route_name && (
                    <div className="p-4 bg-purple-50 border border-purple-200 rounded-md">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        🔗 Route Point Mapping (Optional)
                      </label>
                      <p className="text-xs text-gray-600 mb-3">
                        Manually link this town to a specific route point. Leave blank to use automatic mapping.
                      </p>

                      {loadingRoutePoints ? (
                        <div className="text-gray-500">Loading route points...</div>
                      ) : availableRoutePoints.length > 0 ? (
                        <select
                          value={selectedRoutePointId}
                          onChange={(e) => setSelectedRoutePointId(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          <option value="">-- Auto-assign (nearest route point) --</option>
                          {availableRoutePoints.map(rp => (
                            <option key={rp.id} value={rp.id}>
                              Seq #{rp.sequence_number}: {rp.name} ({rp.point_type})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="text-orange-600 text-sm p-2 bg-orange-50 rounded">
                          <strong>⚠️ No route points available</strong>
                          <p className="text-xs mt-1">
                            The "{townForm.route_name}" route has no route points defined yet.
                            Route points need to be generated before manual mapping is possible.
                            You can still use automatic mapping via "Regenerate Mappings" button.
                          </p>
                        </div>
                      )}

                      {selectedRoutePointId && (
                        <p className="text-xs text-green-600 mt-2">
                          ✓ Will create manual mapping when saved
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sequence Number *
                    </label>
                    <input
                      type="number"
                      value={townForm.sequence_number}
                      onChange={(e) => setTownForm(prev => ({ ...prev, sequence_number: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="1"
                    />
                  </div>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={townForm.is_active}
                      onChange={(e) => setTownForm(prev => ({ ...prev, is_active: e.target.checked }))}
                      className="mr-2"
                    />
                    <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
                      Active
                    </label>
                  </div>

                  {selectedLocation && (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                      <p className="text-sm text-green-700">
                        <strong>Selected Location:</strong><br />
                        Lat: {selectedLocation.lat.toFixed(6)}<br />
                        Lng: {selectedLocation.lng.toFixed(6)}
                      </p>
                    </div>
                  )}

                  <div className="flex space-x-3">
                    <button
                      onClick={handleSaveTown}
                      disabled={loading || !selectedLocation}
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      {loading ? 'Saving...' : editingTown ? 'Update Town' : 'Create Town'}
                    </button>
                    {!editingTown && (
                      <button
                        type="button"
                        onClick={() => handleInsertTownWithSequenceHandling()}
                        disabled={loading || !selectedLocation}
                        className="flex-1 bg-orange-600 text-white py-2 px-4 rounded-md hover:bg-orange-700 disabled:opacity-50 transition-colors text-sm"
                        title="Create town with automatic sequence conflict resolution"
                      >
                        {loading ? 'Saving...' : 'Smart Create'}
                      </button>
                    )}
                    <button
                      onClick={handleCancel}
                      className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Towns List with Drag and Drop */}
            <div className="max-h-96 overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-800">
                  Towns ({towns.length})
                </h3>
                {towns.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <label className="flex items-center text-sm">
                      <input
                        type="checkbox"
                        checked={selectedTowns.size === towns.length && towns.length > 0}
                        onChange={(e) => handleSelectAllTowns(e.target.checked)}
                        className="mr-2"
                      />
                      Select All
                    </label>
                    {selectedTowns.size > 0 && (
                      <span className="text-sm text-blue-600 font-medium">
                        {selectedTowns.size} selected
                      </span>
                    )}
                  </div>
                )}
              </div>
              
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading towns...</p>
                </div>
              ) : towns.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  <p>No towns found. Add your first town to get started.</p>
                </div>
              ) : (
                <DragDropContext onDragEnd={handleDragEnd}>
                  <Droppable droppableId="towns">
                    {(provided) => (
                      <div {...provided.droppableProps} ref={provided.innerRef}>
                        {towns.map((town, index) => (
                          <Draggable key={town.id} draggableId={town.id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                className={`border border-gray-200 rounded-lg p-4 mb-3 ${
                                  snapshot.isDragging ? 'shadow-lg bg-blue-50' : 'bg-white'
                                } ${!town.is_active ? 'opacity-60' : ''}`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center flex-1">
                                    <input
                                      type="checkbox"
                                      checked={selectedTowns.has(town.id)}
                                      onChange={(e) => handleTownSelection(town.id, e.target.checked)}
                                      className="mr-3"
                                      onClick={(e) => e.stopPropagation()}
                                    />
                                    <div 
                                      {...provided.dragHandleProps}
                                      className="mr-3 text-gray-400 cursor-grab"
                                    >
                                      ⋮⋮
                                    </div>
                                    <div className="flex-1">
                                      <div className="flex items-center space-x-2">
                                        <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded">
                                          #{town.sequence_number}
                                        </span>
                                        <h4 className="font-medium text-gray-900">{town.name}</h4>
                                        <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded">
                                          {town.route_name || 'No Route'}
                                        </span>
                                        {!town.is_active && (
                                          <span className="bg-red-100 text-red-800 text-xs font-medium px-2 py-1 rounded">
                                            Inactive
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-sm text-gray-600 mt-1">
                                        {town.coordinates.lat.toFixed(4)}, {town.coordinates.lng.toFixed(4)}
                                      </p>
                                      {/* Route Point Mapping Info */}
                                      {townMappings[town.id] && (
                                        <div className="mt-2 p-2 bg-gray-50 rounded border border-gray-200">
                                          {townMappings[town.id].mapped ? (
                                            <div className="text-xs">
                                              <div className="flex items-center space-x-2 mb-1">
                                                <span className="font-semibold text-gray-700">Route Point:</span>
                                                <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded">
                                                  {townMappings[town.id].mapping.route_point_name}
                                                </span>
                                                <span className="bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded">
                                                  Seq #{townMappings[town.id].mapping.sequence_number}
                                                </span>
                                              </div>
                                              <div className="flex items-center space-x-2 text-gray-600">
                                                <span>Distance: {townMappings[town.id].mapping.distance_miles} mi</span>
                                                <span>•</span>
                                                <span>{townMappings[town.id].mapping.route_name} Route</span>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="text-xs text-orange-600 flex items-center">
                                              ⚠️ No mapping found - click "Regenerate Mappings"
                                            </div>
                                          )}
                                        </div>
                                      )}
                                      {loadingMappings && !townMappings[town.id] && (
                                        <div className="mt-2 text-xs text-gray-500">
                                          Loading mapping...
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                  
                                  <div className="flex space-x-2">
                                    <button
                                      onClick={() => handleEditTown(town)}
                                      className="text-blue-600 hover:text-blue-800 text-sm"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => handleToggleActive(town)}
                                      className={`text-sm ${
                                        town.is_active ? 'text-orange-600 hover:text-orange-800' : 'text-green-600 hover:text-green-800'
                                      }`}
                                    >
                                      {town.is_active ? 'Disable' : 'Enable'}
                                    </button>
                                    <button
                                      onClick={() => handleDeleteTown(town.id, town.name)}
                                      className="text-red-600 hover:text-red-800 text-sm"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </DragDropContext>
              )}
            </div>
          </div>
        </div>

        {/* Right Panel - Interactive Map */}
        <div className="lg:w-1/2">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Interactive Map</h3>
            
            {(isAddingTown || editingTown) && (
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-sm text-yellow-700">
                  <strong>📍 Click anywhere on the map</strong> to set the town location.
                  {editingTown && ' Current location is shown with an orange marker.'}
                </p>
              </div>
            )}

            <div className={`h-96 rounded-lg overflow-hidden border ${showBulkAssignment ? 'opacity-10 pointer-events-none' : ''}`}>
            <MapContainer 
              center={mapCenter} 
              zoom={13} 
              style={{ height: '100%', width: '100%' }}
              ref={mapRef}
            >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                
                {/* Show all existing towns */}
                {towns.map(town => (
                  <Marker
                    key={town.id}
                    position={[town.coordinates.lat, town.coordinates.lng]}
                    icon={L.icon({
                      ...townMarkerIcon,
                      iconUrl: town.is_active 
                        ? 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png'
                        : 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png'
                    })}
                  >
                    <Popup>
                      <div>
                        <h4 className="font-medium">{town.name}</h4>
                        <p className="text-sm text-gray-600">Sequence: #{town.sequence_number}</p>
                        <p className="text-sm text-gray-600">
                          {town.coordinates.lat.toFixed(6)}, {town.coordinates.lng.toFixed(6)}
                        </p>
                        <p className={`text-sm ${town.is_active ? 'text-green-600' : 'text-red-600'}`}>
                          {town.is_active ? 'Active' : 'Inactive'}
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {/* Show selected location for new/editing town */}
                {selectedLocation && (
                  <Marker
                    position={[selectedLocation.lat, selectedLocation.lng]}
                    icon={L.icon({
                      ...townMarkerIcon,
                      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png'
                    })}
                  >
                    <Popup>
                      <div>
                        <h4 className="font-medium">
                          {editingTown ? `Editing: ${townForm.name}` : 'New Town Location'}
                        </h4>
                        <p className="text-sm text-gray-600">
                          {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                        </p>
                      </div>
                    </Popup>
                  </Marker>
                )}

                {/* Map click handler */}
                <MapClickHandler />
              </MapContainer>
            </div>

            {/* Map Legend */}
            <div className="mt-4 text-xs text-gray-600">
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                  <span>Active Towns</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                  <span>Inactive Towns</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-orange-500 rounded-full mr-2"></div>
                  <span>Selected Location</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Route Assignment Modal */}
      {showBulkAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999]">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Assign Route to {selectedTowns.size} Towns
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Route Name
                </label>
                <div className="flex space-x-2">
                  <select
                    value={bulkRouteAssignment}
                    onChange={(e) => setBulkRouteAssignment(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select existing route...</option>
                    {routeNames.map(routeName => (
                      <option key={routeName} value={routeName}>
                        {routeName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={bulkRouteAssignment}
                    onChange={(e) => setBulkRouteAssignment(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Or enter new route name"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Select from existing routes or enter a new route name
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                <p className="text-sm text-blue-700">
                  <strong>📝 Smart Assignment:</strong> Sequence conflicts will be automatically resolved by assigning new sequence numbers at the end of the target route.
                </p>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                <p className="text-sm text-yellow-700">
                  <strong>Selected Towns:</strong>
                </p>
                <div className="mt-1 max-h-32 overflow-y-auto">
                  {Array.from(selectedTowns).map(townId => {
                    const town = towns.find(t => t.id === townId);
                    return town ? (
                      <div key={townId} className="text-xs text-yellow-800">
                        • {town.name} (#{town.sequence_number}) - {town.route_name || 'No Route'}
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowBulkAssignment(false);
                  setBulkRouteAssignment('');
                }}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkRouteAssignment}
                disabled={loading || !bulkRouteAssignment.trim()}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Assigning...' : 'Assign Route'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TownManagement;