/*
 * Route Definition Management Component
 * 
 * Admin interface for managing bus route definitions.
 * Features:
 * - Route creation with waypoints
 * - Drag-and-drop waypoint ordering
 * - Bidirectional route settings
 * - Route visualization on map
 * 
 * USAGE: Add to AdminPanel.js as a new tab
 */

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';
import axios from 'axios';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { API } from '../../utils/config';

const RouteDefinitionManagement = () => {
  const [routes, setRoutes] = useState([]);
  const [routePoints, setRoutePoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState('all');
  const [filterBidirectional, setFilterBidirectional] = useState('all');

  const [routeForm, setRouteForm] = useState({
    name: '',
    waypoints: [],
    is_bidirectional: true,
    is_active: true
  });

  // Load data on component mount
  useEffect(() => {
    loadRoutes();
    loadRoutePoints();
  }, [searchQuery, filterActive, filterBidirectional]);

  const loadRoutes = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (filterActive !== 'all') {
        params.append('is_active', filterActive === 'active');
      }
      if (filterBidirectional !== 'all') {
        params.append('is_bidirectional', filterBidirectional === 'bidirectional');
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }
      params.append('sort_by', 'name');
      params.append('order', 'asc');

      const response = await axios.get(`${API}/admin/route-definitions?${params}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      setRoutes(response.data);
      setError('');
    } catch (error) {
      console.error('Error loading routes:', error);
      setError('Failed to load routes');
    } finally {
      setLoading(false);
    }
  };

  const loadRoutePoints = async () => {
    try {
      const response = await axios.get(`${API}/route-points?is_active=true`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setRoutePoints(response.data);
    } catch (error) {
      console.error('Error loading route points:', error);
    }
  };

  const handleCreateRoute = () => {
    setIsCreating(true);
    setEditingRoute(null);
    setSelectedRoute(null);
    setRouteForm({
      name: '',
      waypoints: [],
      is_bidirectional: true,
      is_active: true
    });
  };

  const handleEditRoute = (route) => {
    setEditingRoute(route);
    setIsCreating(false);
    setSelectedRoute(route);
    setRouteForm({
      name: route.name,
      waypoints: route.waypoints,
      is_bidirectional: route.is_bidirectional,
      is_active: route.is_active
    });
  };

  const handleAddWaypoint = (routePointId) => {
    const routePoint = routePoints.find(rp => rp.id === routePointId);
    if (!routePoint) return;

    const newWaypoint = {
      id: `wp_${Date.now()}`,
      route_point_id: routePointId,
      sequence_number: routeForm.waypoints.length + 1,
      coordinates: { lat: routePoint.latitude, lng: routePoint.longitude },
      is_major_stop: routePoint.is_stop || true,
      estimated_travel_time_from_previous: routeForm.waypoints.length > 0 ? 30 : null
    };

    setRouteForm(prev => ({
      ...prev,
      waypoints: [...prev.waypoints, newWaypoint]
    }));
  };

  const handleRemoveWaypoint = (waypointIndex) => {
    setRouteForm(prev => ({
      ...prev,
      waypoints: prev.waypoints.filter((_, index) => index !== waypointIndex)
        .map((wp, index) => ({ ...wp, sequence_number: index + 1 }))
    }));
  };

  const handleWaypointDragEnd = (result) => {
    if (!result.destination) return;

    const waypoints = Array.from(routeForm.waypoints);
    const [reorderedWaypoint] = waypoints.splice(result.source.index, 1);
    waypoints.splice(result.destination.index, 0, reorderedWaypoint);

    // Update sequence numbers
    const updatedWaypoints = waypoints.map((wp, index) => ({
      ...wp,
      sequence_number: index + 1
    }));

    setRouteForm(prev => ({
      ...prev,
      waypoints: updatedWaypoints
    }));
  };

  const handleSaveRoute = async () => {
    try {
      setLoading(true);
      
      if (!routeForm.name.trim()) {
        setError('Route name is required');
        return;
      }

      if (routeForm.waypoints.length < 2) {
        setError('Route must have at least 2 waypoints');
        return;
      }

      const routeData = {
        name: routeForm.name,
        waypoints: routeForm.waypoints.map(wp => ({
          route_point_id: wp.route_point_id,
          sequence_number: wp.sequence_number,
          coordinates: wp.coordinates,
          is_major_stop: wp.is_major_stop,
          estimated_travel_time_from_previous: wp.estimated_travel_time_from_previous
        })),
        is_bidirectional: routeForm.is_bidirectional,
        is_active: routeForm.is_active
      };

      if (editingRoute) {
        await axios.put(`${API}/admin/route-definitions/${editingRoute.id}`, routeData, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        });
        setSuccess('Route updated successfully');
      } else {
        await axios.post(`${API}/admin/route-definitions/`, routeData, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        });
        setSuccess('Route created successfully');
      }

      setIsCreating(false);
      setEditingRoute(null);
      await loadRoutes();
      
    } catch (error) {
      console.error('Error saving route:', error);
      setError(error.response?.data?.detail || 'Failed to save route');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteRoute = async (routeId, routeName) => {
    if (!window.confirm(`Are you sure you want to delete route "${routeName}"?`)) {
      return;
    }

    try {
      setLoading(true);
      await axios.delete(`${API}/admin/route-definitions/${routeId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setSuccess('Route deleted successfully');
      await loadRoutes();
    } catch (error) {
      console.error('Error deleting route:', error);
      setError(error.response?.data?.detail || 'Failed to delete route');
    } finally {
      setLoading(false);
    }
  };

  const handleViewRoute = (route) => {
    setSelectedRoute(route);
  };

  const handleCancel = () => {
    setIsCreating(false);
    setEditingRoute(null);
    setRouteForm({
      name: '',
      waypoints: [],
      is_bidirectional: true,
      is_active: true
    });
  };

  const getRoutePointName = (routePointId) => {
    const routePoint = routePoints.find(rp => rp.id === routePointId);
    return routePoint ? routePoint.name : 'Unknown Route Point';
  };

  const getRoutePolylinePositions = (route) => {
    return route.waypoints
      .sort((a, b) => a.sequence_number - b.sequence_number)
      .map(wp => [wp.coordinates.lat, wp.coordinates.lng]);
  };

  return (
    <div className="route-management p-6 max-w-7xl mx-auto">
      <div className="flex flex-col xl:flex-row gap-6">
        
        {/* Left Panel - Route Management */}
        <div className="xl:w-1/2">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Route Management</h2>
              <button
                onClick={handleCreateRoute}
                disabled={loading || isCreating || editingRoute}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                + Create Route
              </button>
            </div>

            {/* Search and Filters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <input
                type="text"
                placeholder="Search routes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              
              <select
                value={filterActive}
                onChange={(e) => setFilterActive(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Routes</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>

              <select
                value={filterBidirectional}
                onChange={(e) => setFilterBidirectional(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Types</option>
                <option value="bidirectional">Bidirectional</option>
                <option value="unidirectional">Unidirectional</option>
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

            {/* Create/Edit Route Form */}
            {(isCreating || editingRoute) && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="text-lg font-semibold text-blue-800 mb-4">
                  {editingRoute ? 'Edit Route' : 'Create New Route'}
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Route Name *
                    </label>
                    <input
                      type="text"
                      value={routeForm.name}
                      onChange={(e) => setRouteForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter route name"
                    />
                  </div>

                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={routeForm.is_bidirectional}
                        onChange={(e) => setRouteForm(prev => ({ ...prev, is_bidirectional: e.target.checked }))}
                        className="mr-2"
                      />
                      <span className="text-sm font-medium text-gray-700">Bidirectional</span>
                    </label>
                    
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={routeForm.is_active}
                        onChange={(e) => setRouteForm(prev => ({ ...prev, is_active: e.target.checked }))}
                        className="mr-2"
                      />
                      <span className="text-sm font-medium text-gray-700">Active</span>
                    </label>
                  </div>

                  {/* Add Waypoint */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Add Waypoint
                    </label>
                    <select
                      onChange={(e) => e.target.value && handleAddWaypoint(e.target.value)}
                      value=""
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select a route point to add as waypoint...</option>
                      {routePoints
                        .filter(routePoint => !routeForm.waypoints.find(wp => wp.route_point_id === routePoint.id))
                        .map(routePoint => (
                          <option key={routePoint.id} value={routePoint.id}>
                            #{routePoint.sequence_number} - {routePoint.name} ({routePoint.point_type})
                          </option>
                        ))
                      }
                    </select>
                  </div>

                  {/* Waypoints List */}
                  {routeForm.waypoints.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Route Waypoints ({routeForm.waypoints.length})
                      </label>
                      
                      <DragDropContext onDragEnd={handleWaypointDragEnd}>
                        <Droppable droppableId="waypoints">
                          {(provided) => (
                            <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                              {routeForm.waypoints
                                .sort((a, b) => a.sequence_number - b.sequence_number)
                                .map((waypoint, index) => (
                                  <Draggable key={waypoint.id} draggableId={waypoint.id} index={index}>
                                    {(provided, snapshot) => (
                                      <div
                                        ref={provided.innerRef}
                                        {...provided.draggableProps}
                                        className={`border border-gray-200 rounded-lg p-3 ${
                                          snapshot.isDragging ? 'shadow-lg bg-blue-50' : 'bg-white'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex items-center flex-1">
                                            <div 
                                              {...provided.dragHandleProps}
                                              className="mr-3 text-gray-400 cursor-grab"
                                            >
                                              ⋮⋮
                                            </div>
                                            <div className="flex-1">
                                              <div className="flex items-center space-x-2">
                                                <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded">
                                                  #{waypoint.sequence_number}
                                                </span>
                                                <span className="font-medium text-gray-900">
                                                  {getRoutePointName(waypoint.route_point_id)}
                                                </span>
                                                {waypoint.is_major_stop && (
                                                  <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded">
                                                    Major Stop
                                                  </span>
                                                )}
                                              </div>
                                              {waypoint.estimated_travel_time_from_previous && (
                                                <p className="text-sm text-gray-600 mt-1">
                                                  ~{waypoint.estimated_travel_time_from_previous} min from previous
                                                </p>
                                              )}
                                            </div>
                                          </div>
                                          
                                          <button
                                            onClick={() => handleRemoveWaypoint(index)}
                                            className="text-red-600 hover:text-red-800 text-sm ml-3"
                                          >
                                            Remove
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </Draggable>
                                ))
                              }
                              {provided.placeholder}
                            </div>
                          )}
                        </Droppable>
                      </DragDropContext>
                    </div>
                  )}

                  <div className="flex space-x-3">
                    <button
                      onClick={handleSaveRoute}
                      disabled={loading || routeForm.waypoints.length < 2}
                      className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      {loading ? 'Saving...' : editingRoute ? 'Update Route' : 'Create Route'}
                    </button>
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

            {/* Routes List */}
            <div className="max-h-96 overflow-y-auto">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Routes ({routes.length})
              </h3>
              
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-2 text-gray-600">Loading routes...</p>
                </div>
              ) : routes.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  <p>No routes found. Create your first route to get started.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {routes.map((route) => (
                    <div key={route.id} className={`border border-gray-200 rounded-lg p-4 bg-white ${!route.is_active ? 'opacity-60' : ''}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h4 className="font-medium text-gray-900">{route.name}</h4>
                            {route.is_bidirectional && (
                              <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded">
                                ↔ Bidirectional
                              </span>
                            )}
                            {!route.is_active && (
                              <span className="bg-red-100 text-red-800 text-xs font-medium px-2 py-1 rounded">
                                Inactive
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">
                            {route.waypoints.length} waypoints
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {route.waypoints
                              .sort((a, b) => a.sequence_number - b.sequence_number)
                              .map(wp => getRoutePointName(wp.route_point_id))
                              .join(' → ')
                            }
                          </p>
                        </div>
                        
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleViewRoute(route)}
                            className="text-green-600 hover:text-green-800 text-sm"
                          >
                            View
                          </button>
                          <button
                            onClick={() => handleEditRoute(route)}
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteRoute(route.id, route.name)}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Panel - Route Visualization Map */}
        <div className="xl:w-1/2">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Route Visualization
              {selectedRoute && (
                <span className="text-sm font-normal text-gray-600 ml-2">
                  - {selectedRoute.name}
                </span>
              )}
            </h3>
            
            <div className="h-96 rounded-lg overflow-hidden border">
              <MapContainer 
                center={[17.5059, -88.1966]} 
                zoom={10} 
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                
                {/* Show all route points */}
                {routePoints.map(routePoint => (
                  <Marker
                    key={routePoint.id}
                    position={[routePoint.latitude, routePoint.longitude]}
                    icon={L.icon({
                      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-blue.png',
                      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
                      iconSize: [20, 32],
                      iconAnchor: [10, 32],
                      popupAnchor: [1, -34],
                      shadowSize: [32, 32]
                    })}
                  >
                    <Popup>
                      <div>
                        <h4 className="font-medium">{routePoint.name}</h4>
                        <p className="text-sm text-gray-600">#{routePoint.sequence_number} - {routePoint.point_type}</p>
                        {routePoint.description && (
                          <p className="text-xs text-gray-500">{routePoint.description}</p>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {/* Show selected route */}
                {selectedRoute && selectedRoute.waypoints.length > 1 && (
                  <>
                    {/* Route polyline */}
                    <Polyline
                      positions={getRoutePolylinePositions(selectedRoute)}
                      color="red"
                      weight={4}
                      opacity={0.8}
                    />
                    
                    {/* Route waypoints */}
                    {selectedRoute.waypoints
                      .sort((a, b) => a.sequence_number - b.sequence_number)
                      .map((waypoint, index) => (
                        <Marker
                          key={waypoint.id}
                          position={[waypoint.coordinates.lat, waypoint.coordinates.lng]}
                          icon={L.icon({
                            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
                            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
                            iconSize: [25, 41],
                            iconAnchor: [12, 41],
                            popupAnchor: [1, -34],
                            shadowSize: [41, 41]
                          })}
                        >
                          <Popup>
                            <div>
                              <h4 className="font-medium">{getRoutePointName(waypoint.route_point_id)}</h4>
                              <p className="text-sm text-gray-600">Waypoint #{waypoint.sequence_number}</p>
                              {waypoint.estimated_travel_time_from_previous && (
                                <p className="text-sm text-gray-600">
                                  ~{waypoint.estimated_travel_time_from_previous} min
                                </p>
                              )}
                            </div>
                          </Popup>
                        </Marker>
                      ))
                    }
                  </>
                )}

                {/* Show current route being created/edited */}
                {(isCreating || editingRoute) && routeForm.waypoints.length > 1 && (
                  <>
                    <Polyline
                      positions={routeForm.waypoints
                        .sort((a, b) => a.sequence_number - b.sequence_number)
                        .map(wp => [wp.coordinates.lat, wp.coordinates.lng])
                      }
                      color="orange"
                      weight={3}
                      opacity={0.8}
                      dashArray="5, 10"
                    />
                    
                    {routeForm.waypoints
                      .sort((a, b) => a.sequence_number - b.sequence_number)
                      .map((waypoint, index) => (
                        <Marker
                          key={waypoint.id}
                          position={[waypoint.coordinates.lat, waypoint.coordinates.lng]}
                          icon={L.icon({
                            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-orange.png',
                            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
                            iconSize: [25, 41],
                            iconAnchor: [12, 41],
                            popupAnchor: [1, -34],
                            shadowSize: [41, 41]
                          })}
                        >
                          <Popup>
                            <div>
                              <h4 className="font-medium">{getRoutePointName(waypoint.route_point_id)}</h4>
                              <p className="text-sm text-gray-600">Waypoint #{waypoint.sequence_number}</p>
                              <p className="text-sm text-orange-600">
                                {editingRoute ? 'Editing' : 'Creating'}
                              </p>
                            </div>
                          </Popup>
                        </Marker>
                      ))
                    }
                  </>
                )}
              </MapContainer>
            </div>

            {/* Map Legend */}
            <div className="mt-4 text-xs text-gray-600">
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                  <span>Available Route Points</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                  <span>Selected Route</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-3 bg-orange-500 rounded-full mr-2"></div>
                  <span>Creating/Editing</span>
                </div>
                <div className="flex items-center">
                  <div className="w-3 h-1 bg-red-500 mr-2"></div>
                  <span>Route Path</span>
                </div>
              </div>
            </div>
            
            {selectedRoute && (
              <div className="mt-4 p-3 bg-gray-50 rounded-md">
                <h4 className="font-medium text-gray-800 mb-2">Route Details</h4>
                <div className="text-sm text-gray-600 space-y-1">
                  <p><strong>Name:</strong> {selectedRoute.name}</p>
                  <p><strong>Waypoints:</strong> {selectedRoute.waypoints.length}</p>
                  <p><strong>Type:</strong> {selectedRoute.is_bidirectional ? 'Bidirectional' : 'Unidirectional'}</p>
                  <p><strong>Status:</strong> {selectedRoute.is_active ? 'Active' : 'Inactive'}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RouteDefinitionManagement;