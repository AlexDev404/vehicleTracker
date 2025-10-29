/*
 * Van Route Management Component
 *
 * Admin interface for managing shuttle van routes.
 * Features:
 * - Interactive map for drawing routes by clicking points
 * - Route listing with color-coded visualization
 * - Create, edit, delete, and toggle active status
 * - Color picker for route visualization
 * - Real-time preview of route polylines
 */

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Polyline, useMapEvents, Marker, Popup } from 'react-leaflet';
import axios from 'axios';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { API } from '../../utils/config';

const VanRouteManagement = () => {
  const [routes, setRoutes] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingRoute, setEditingRoute] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [activeTab, setActiveTab] = useState('details');
  const [editingStop, setEditingStop] = useState(null);
  const [isAddingStop, setIsAddingStop] = useState(false);

  const [routeForm, setRouteForm] = useState({
    name: '',
    color: '#3B82F6', // Default blue
    coordinates: [],
    description: '',
    is_active: true,
    average_speed_kmh: 30.0,
    eta_enabled: false,
    assigned_vehicle_ids: [],
    stops: []
  });

  const [stopForm, setStopForm] = useState({
    name: '',
    description: '',
    position: null,
    schedule: [],
    sequence: 1,
    is_active: true
  });

  // Predefined color palette for routes
  const colorPalette = [
    { name: 'Blue', value: '#3B82F6' },
    { name: 'Green', value: '#10B981' },
    { name: 'Red', value: '#EF4444' },
    { name: 'Orange', value: '#F97316' },
    { name: 'Purple', value: '#8B5CF6' },
    { name: 'Pink', value: '#EC4899' },
    { name: 'Teal', value: '#14B8A6' },
    { name: 'Yellow', value: '#F59E0B' }
  ];

  // Load routes and vehicles on component mount
  useEffect(() => {
    loadRoutes();
    loadVehicles();
  }, []);

  const loadRoutes = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/admin/van-routes/`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setRoutes(response.data);
      setError('');
    } catch (error) {
      console.error('Error loading van routes:', error);
      setError('Failed to load van routes');
    } finally {
      setLoading(false);
    }
  };

  const loadVehicles = async () => {
    try {
      const response = await axios.get(`${API}/vehicles/`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setVehicles(response.data);
    } catch (error) {
      console.error('Error loading vehicles:', error);
    }
  };

  const handleCreateRoute = () => {
    setIsCreating(true);
    setEditingRoute(null);
    setSelectedRoute(null);
    setActiveTab('details');
    setRouteForm({
      name: '',
      color: '#3B82F6',
      coordinates: [],
      description: '',
      is_active: true,
      average_speed_kmh: 30.0,
      eta_enabled: false,
      assigned_vehicle_ids: [],
      stops: []
    });
  };

  const handleEditRoute = async (routeId) => {
    try {
      const response = await axios.get(`${API}/admin/van-routes/${routeId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });

      const route = response.data;
      setEditingRoute(route);
      setIsCreating(true);
      setSelectedRoute(null);
      setActiveTab('details');
      setRouteForm({
        name: route.name,
        color: route.color,
        coordinates: route.coordinates,
        description: route.description || '',
        is_active: route.is_active,
        average_speed_kmh: route.average_speed_kmh || 30.0,
        eta_enabled: route.eta_enabled || false,
        assigned_vehicle_ids: route.assigned_vehicle_ids || [],
        stops: route.stops || []
      });
    } catch (error) {
      console.error('Error loading route for editing:', error);
      setError('Failed to load route for editing');
    }
  };

  const handleSaveRoute = async () => {
    if (!routeForm.name.trim()) {
      setError('Route name is required');
      return;
    }

    if (routeForm.coordinates.length < 2) {
      setError('Route must have at least 2 points');
      return;
    }

    try {
      if (editingRoute) {
        // Update existing route
        await axios.put(
          `${API}/admin/van-routes/${editingRoute.id}`,
          routeForm,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
            }
          }
        );
        setSuccess('Route updated successfully');
      } else {
        // Create new route
        await axios.post(
          `${API}/admin/van-routes/`,
          routeForm,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
            }
          }
        );
        setSuccess('Route created successfully');
      }

      setIsCreating(false);
      setEditingRoute(null);
      loadRoutes();

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error saving route:', error);
      setError(error.response?.data?.detail || 'Failed to save route');
    }
  };

  const handleDeleteRoute = async (routeId) => {
    if (!window.confirm('Are you sure you want to delete this route?')) {
      return;
    }

    try {
      await axios.delete(`${API}/admin/van-routes/${routeId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setSuccess('Route deleted successfully');
      loadRoutes();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error deleting route:', error);
      setError('Failed to delete route');
    }
  };

  const handleToggleActive = async (route) => {
    try {
      await axios.put(
        `${API}/admin/van-routes/${route.id}`,
        { is_active: !route.is_active },
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        }
      );
      setSuccess(`Route ${!route.is_active ? 'activated' : 'deactivated'} successfully`);
      loadRoutes();
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error toggling route status:', error);
      setError('Failed to update route status');
    }
  };

  const handleViewRoute = async (routeId) => {
    try {
      const response = await axios.get(`${API}/admin/van-routes/${routeId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        }
      });
      setSelectedRoute(response.data);
      setIsCreating(false);
      setEditingRoute(null);
    } catch (error) {
      console.error('Error loading route:', error);
      setError('Failed to load route');
    }
  };

  const handleClearDrawing = () => {
    setRouteForm(prev => ({ ...prev, coordinates: [] }));
  };

  const handleUndoLastPoint = () => {
    setRouteForm(prev => ({
      ...prev,
      coordinates: prev.coordinates.slice(0, -1)
    }));
  };

  // Stop Management Functions
  const handleAddStop = () => {
    setIsAddingStop(true);
    setEditingStop(null);
    setStopForm({
      name: '',
      description: '',
      position: null,
      schedule: [],
      sequence: routeForm.stops.length + 1,
      is_active: true
    });
  };

  const handleEditStop = (stop) => {
    setIsAddingStop(true);
    setEditingStop(stop);
    setStopForm({
      name: stop.name,
      description: stop.description || '',
      position: stop.position,
      schedule: stop.schedule || [],
      sequence: stop.sequence,
      is_active: stop.is_active
    });
  };

  const handleSaveStop = async () => {
    if (!stopForm.name.trim()) {
      setError('Stop name is required');
      return;
    }

    if (!stopForm.position) {
      setError('Stop position is required - click on the map to place the stop');
      return;
    }

    try {
      if (editingRoute) {
        // If we're editing an existing route, use the API
        if (editingStop) {
          // Update existing stop
          await axios.put(
            `${API}/admin/van-routes/${editingRoute.id}/stops/${editingStop.id}`,
            stopForm,
            {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
              }
            }
          );
          setSuccess('Stop updated successfully');
        } else {
          // Add new stop
          await axios.post(
            `${API}/admin/van-routes/${editingRoute.id}/stops`,
            stopForm,
            {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
              }
            }
          );
          setSuccess('Stop added successfully');
        }

        // Reload the route to get updated stops
        const response = await axios.get(`${API}/admin/van-routes/${editingRoute.id}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        });
        setRouteForm(prev => ({ ...prev, stops: response.data.stops }));
      } else {
        // If we're creating a new route, just update local state
        if (editingStop) {
          setRouteForm(prev => ({
            ...prev,
            stops: prev.stops.map(s => s.id === editingStop.id ? { ...stopForm, id: editingStop.id } : s)
          }));
        } else {
          const newStop = {
            ...stopForm,
            id: `temp-${Date.now()}` // Temporary ID for new routes
          };
          setRouteForm(prev => ({
            ...prev,
            stops: [...prev.stops, newStop]
          }));
        }
        setSuccess('Stop added to route');
      }

      setIsAddingStop(false);
      setEditingStop(null);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error saving stop:', error);
      setError(error.response?.data?.detail || 'Failed to save stop');
    }
  };

  const handleDeleteStop = async (stop) => {
    if (!window.confirm(`Are you sure you want to delete stop "${stop.name}"?`)) {
      return;
    }

    try {
      if (editingRoute && stop.id && !stop.id.startsWith('temp-')) {
        // Delete from server
        await axios.delete(`${API}/admin/van-routes/${editingRoute.id}/stops/${stop.id}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        });
        setSuccess('Stop deleted successfully');

        // Reload the route
        const response = await axios.get(`${API}/admin/van-routes/${editingRoute.id}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        });
        setRouteForm(prev => ({ ...prev, stops: response.data.stops }));
      } else {
        // Remove from local state
        setRouteForm(prev => ({
          ...prev,
          stops: prev.stops.filter(s => s.id !== stop.id)
        }));
        setSuccess('Stop removed from route');
      }

      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error deleting stop:', error);
      setError('Failed to delete stop');
    }
  };

  const handleAddScheduleTime = () => {
    setStopForm(prev => ({
      ...prev,
      schedule: [...prev.schedule, { time: '08:00', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] }]
    }));
  };

  const handleRemoveScheduleTime = (index) => {
    setStopForm(prev => ({
      ...prev,
      schedule: prev.schedule.filter((_, i) => i !== index)
    }));
  };

  const handleUpdateScheduleTime = (index, field, value) => {
    setStopForm(prev => ({
      ...prev,
      schedule: prev.schedule.map((sched, i) =>
        i === index ? { ...sched, [field]: value } : sched
      )
    }));
  };

  const toggleScheduleDay = (index, day) => {
    setStopForm(prev => ({
      ...prev,
      schedule: prev.schedule.map((sched, i) => {
        if (i !== index) return sched;
        const days = sched.days.includes(day)
          ? sched.days.filter(d => d !== day)
          : [...sched.days, day];
        return { ...sched, days };
      })
    }));
  };

  // Map component for drawing routes and placing stops
  const MapClickHandler = () => {
    useMapEvents({
      click: (e) => {
        if (isCreating && activeTab === 'details') {
          // Add route coordinate
          const { lat, lng } = e.latlng;
          setRouteForm(prev => ({
            ...prev,
            coordinates: [...prev.coordinates, { lat, lng }]
          }));
        } else if (isCreating && activeTab === 'stops' && isAddingStop) {
          // Place stop on map
          const { lat, lng } = e.latlng;
          setStopForm(prev => ({
            ...prev,
            position: { lat, lng }
          }));
        }
      }
    });
    return null;
  };

  // Create markers for route points
  const createPointIcon = (index, total) => {
    const isFirst = index === 0;
    const isLast = index === total - 1;
    const color = isFirst ? '#10B981' : isLast ? '#EF4444' : '#3B82F6';

    return L.divIcon({
      html: `<div style="
        background-color: ${color};
        width: 12px;
        height: 12px;
        border-radius: 50%;
        border: 2px solid white;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      "></div>`,
      className: '',
      iconSize: [12, 12],
      iconAnchor: [6, 6]
    });
  };

  // Create markers for stops
  const createStopIcon = (sequence, color) => {
    return L.divIcon({
      html: `<div style="
        background: white;
        border: 3px solid ${color};
        border-radius: 50%;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: bold;
        font-size: 14px;
        color: ${color};
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      ">${sequence}</div>`,
      className: '',
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">🚐 Van Route Management</h2>
          <p className="text-gray-600 mt-1">
            Create and manage shuttle van routes for map visualization
          </p>
        </div>
        <button
          onClick={handleCreateRoute}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center"
          disabled={isCreating}
        >
          <span className="mr-2">+</span>
          Create New Route
        </button>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
          <button
            onClick={() => setError('')}
            className="float-right text-red-700 hover:text-red-900"
          >
            ✕
          </button>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Side - Route List or Form */}
        <div className="space-y-4">
          {isCreating ? (
            /* Route Creation/Edit Form */
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  {editingRoute ? 'Edit Route' : 'Create New Route'}
                </h3>
              </div>

              {/* Tabs - Show for both creating and editing routes */}
              <div className="border-b border-gray-200">
                <div className="flex">
                  <button
                    onClick={() => setActiveTab('details')}
                    className={`px-6 py-3 font-medium text-sm transition-colors ${
                      activeTab === 'details'
                        ? 'border-b-2 border-blue-600 text-blue-600 bg-blue-50'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    Route Details
                  </button>
                  <button
                    onClick={() => setActiveTab('stops')}
                    className={`px-6 py-3 font-medium text-sm transition-colors ${
                      activeTab === 'stops'
                        ? 'border-b-2 border-blue-600 text-blue-600 bg-blue-50'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                  >
                    Stops ({routeForm.stops.length})
                  </button>
                </div>
              </div>

              <div className="p-6">
                {activeTab === 'details' && (
                  /* Route Details Tab */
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
                    placeholder="e.g., Western Route"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Route Color
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {colorPalette.map((color) => (
                      <button
                        key={color.value}
                        onClick={() => setRouteForm(prev => ({ ...prev, color: color.value }))}
                        className={`p-3 rounded-md border-2 transition-all ${
                          routeForm.color === color.value
                            ? 'border-gray-900 ring-2 ring-blue-500'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                      >
                        {routeForm.color === color.value && (
                          <span className="text-white font-bold">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description (Optional)
                  </label>
                  <textarea
                    value={routeForm.description}
                    onChange={(e) => setRouteForm(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows="3"
                    placeholder="Optional route description"
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={routeForm.is_active}
                    onChange={(e) => setRouteForm(prev => ({ ...prev, is_active: e.target.checked }))}
                    className="mr-2 h-4 w-4 text-blue-600"
                  />
                  <label htmlFor="is_active" className="text-sm text-gray-700">
                    Active (visible on map)
                  </label>
                </div>

                <div className="border-t border-gray-200 pt-4 space-y-4">
                  <h4 className="text-sm font-semibold text-gray-900">Real-time ETA Settings</h4>

                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="eta_enabled"
                      checked={routeForm.eta_enabled}
                      onChange={(e) => setRouteForm(prev => ({ ...prev, eta_enabled: e.target.checked }))}
                      className="mr-2 h-4 w-4 text-blue-600"
                    />
                    <label htmlFor="eta_enabled" className="text-sm text-gray-700">
                      Enable Real-time ETA Display (shows arrival times on frontend)
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Average Speed (km/h)
                    </label>
                    <input
                      type="number"
                      value={routeForm.average_speed_kmh}
                      onChange={(e) => setRouteForm(prev => ({ ...prev, average_speed_kmh: parseFloat(e.target.value) || 30.0 }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min="1"
                      max="100"
                      step="0.1"
                    />
                    <p className="text-xs text-gray-500 mt-1">Used for calculating estimated arrival times</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Assigned Vehicles
                    </label>
                    <select
                      multiple
                      value={routeForm.assigned_vehicle_ids}
                      onChange={(e) => {
                        const selected = Array.from(e.target.selectedOptions, option => option.value);
                        setRouteForm(prev => ({ ...prev, assigned_vehicle_ids: selected }));
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      size="5"
                    >
                      {vehicles.map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.id}>
                          {vehicle.license_plate} - {vehicle.driver_name || 'No driver'}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      Hold Ctrl/Cmd to select multiple vehicles. Selected: {routeForm.assigned_vehicle_ids.length}
                    </p>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">
                    Route Points: {routeForm.coordinates.length}
                  </p>
                  <p className="text-xs text-gray-500">
                    Click on the map to add points. Minimum 2 points required.
                  </p>

                  {routeForm.coordinates.length > 0 && (
                    <div className="mt-2 space-x-2">
                      <button
                        onClick={handleUndoLastPoint}
                        className="text-sm px-3 py-1 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                      >
                        ← Undo Last Point
                      </button>
                      <button
                        onClick={handleClearDrawing}
                        className="text-sm px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                      >
                        Clear All
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex space-x-2 pt-4 border-t border-gray-200 mt-4">
                  <button
                    onClick={handleSaveRoute}
                    disabled={!routeForm.name.trim() || routeForm.coordinates.length < 2}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    💾 Save Route
                  </button>
                  <button
                    onClick={() => {
                      setIsCreating(false);
                      setEditingRoute(null);
                    }}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'stops' && (
              <div className="space-y-4">
                {!isAddingStop ? (
                  /* Stops List View */
                  <>
                    <div className="flex justify-between items-center">
                      <p className="text-sm text-gray-600">
                        Manage scheduled stops along this route
                      </p>
                      <button
                        onClick={handleAddStop}
                        className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm flex items-center"
                      >
                        <span className="mr-1">+</span>
                        Add Stop
                      </button>
                    </div>

                    {routeForm.stops.length === 0 ? (
                      <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                        <div className="text-4xl mb-2">🚏</div>
                        <p className="text-gray-600 font-medium mb-1">No stops yet</p>
                        <p className="text-xs text-gray-500">Click "Add Stop" to create your first stop</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {routeForm.stops
                          .sort((a, b) => a.sequence - b.sequence)
                          .map((stop) => (
                            <div
                              key={stop.id}
                              className="border border-gray-200 rounded-lg p-3 hover:border-blue-300 transition-colors"
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex items-start space-x-3 flex-1">
                                  <div
                                    className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border-2"
                                    style={{
                                      borderColor: routeForm.color,
                                      color: routeForm.color
                                    }}
                                  >
                                    {stop.sequence}
                                  </div>
                                  <div className="flex-1">
                                    <h4 className="font-medium text-gray-900">{stop.name}</h4>
                                    {stop.description && (
                                      <p className="text-xs text-gray-500 mt-1">{stop.description}</p>
                                    )}
                                    <p className="text-xs text-gray-400 mt-1">
                                      📍 {stop.position.lat.toFixed(5)}, {stop.position.lng.toFixed(5)}
                                    </p>
                                    {stop.schedule && stop.schedule.length > 0 && (
                                      <div className="mt-2">
                                        <p className="text-xs font-medium text-gray-600 mb-1">Schedule:</p>
                                        <div className="flex flex-wrap gap-1">
                                          {stop.schedule.map((sched, idx) => (
                                            <span
                                              key={idx}
                                              className="text-xs px-2 py-1 bg-blue-50 text-blue-700 rounded"
                                            >
                                              {sched.time} ({sched.days.length} days)
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex space-x-1 ml-2">
                                  <button
                                    onClick={() => handleEditStop(stop)}
                                    className="p-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                                    title="Edit"
                                  >
                                    ✏️
                                  </button>
                                  <button
                                    onClick={() => handleDeleteStop(stop)}
                                    className="p-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                                    title="Delete"
                                  >
                                    🗑️
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}

                    <div className="flex space-x-2 pt-4 border-t border-gray-200">
                      <button
                        onClick={() => {
                          setIsCreating(false);
                          setEditingRoute(null);
                        }}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                      >
                        Close
                      </button>
                    </div>
                  </>
                ) : (
                  /* Add/Edit Stop Form */
                  <div className="space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded p-3 mb-4">
                      <p className="text-sm text-blue-800">
                        📍 Click on the map to place this stop on the route
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Stop Name *
                      </label>
                      <input
                        type="text"
                        value={stopForm.name}
                        onChange={(e) => setStopForm(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., Market, Main Street, City Center"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Description (Optional)
                      </label>
                      <textarea
                        value={stopForm.description}
                        onChange={(e) => setStopForm(prev => ({ ...prev, description: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        rows="2"
                        placeholder="Additional details about this stop"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Position *
                      </label>
                      {stopForm.position ? (
                        <div className="px-3 py-2 bg-green-50 border border-green-200 rounded-md text-sm text-green-700">
                          ✓ {stopForm.position.lat.toFixed(5)}, {stopForm.position.lng.toFixed(5)}
                        </div>
                      ) : (
                        <div className="px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-md text-sm text-yellow-700">
                          Click on the map to set stop position
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Sequence
                      </label>
                      <input
                        type="number"
                        value={stopForm.sequence}
                        onChange={(e) => setStopForm(prev => ({ ...prev, sequence: parseInt(e.target.value) || 1 }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        min="1"
                      />
                      <p className="text-xs text-gray-500 mt-1">Order of this stop along the route</p>
                    </div>

                    <div className="border-t border-gray-200 pt-4">
                      <div className="flex justify-between items-center mb-3">
                        <label className="block text-sm font-medium text-gray-700">
                          Schedule Times
                        </label>
                        <button
                          onClick={handleAddScheduleTime}
                          className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200"
                        >
                          + Add Time
                        </button>
                      </div>

                      {stopForm.schedule.length === 0 ? (
                        <p className="text-xs text-gray-500 italic">No schedule times yet</p>
                      ) : (
                        <div className="space-y-3">
                          {stopForm.schedule.map((sched, index) => (
                            <div key={index} className="border border-gray-200 rounded p-3 bg-gray-50">
                              <div className="flex justify-between items-start mb-2">
                                <label className="text-xs font-medium text-gray-700">Time</label>
                                <button
                                  onClick={() => handleRemoveScheduleTime(index)}
                                  className="text-xs text-red-600 hover:text-red-800"
                                >
                                  Remove
                                </button>
                              </div>
                              <input
                                type="time"
                                value={sched.time}
                                onChange={(e) => handleUpdateScheduleTime(index, 'time', e.target.value)}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm mb-2"
                              />
                              <label className="text-xs font-medium text-gray-700 block mb-1">Days</label>
                              <div className="grid grid-cols-7 gap-1">
                                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                                  <button
                                    key={day}
                                    onClick={() => toggleScheduleDay(index, day)}
                                    className={`text-xs px-1 py-1 rounded transition-colors ${
                                      sched.days.includes(day)
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                                    }`}
                                  >
                                    {day.substring(0, 2)}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex space-x-2 pt-4 border-t border-gray-200">
                      <button
                        onClick={handleSaveStop}
                        disabled={!stopForm.name.trim() || !stopForm.position}
                        className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {editingStop ? '💾 Update Stop' : '💾 Add Stop'}
                      </button>
                      <button
                        onClick={() => {
                          setIsAddingStop(false);
                          setEditingStop(null);
                        }}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
            /* Route List */
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="p-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  Existing Routes ({routes.length})
                </h3>
              </div>

              {loading ? (
                <div className="p-8 text-center">
                  <div className="text-gray-400 text-2xl mb-2">⏳</div>
                  <p className="text-gray-600">Loading routes...</p>
                </div>
              ) : routes.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="text-gray-400 text-4xl mb-4">🗺️</div>
                  <p className="text-gray-600">No routes created yet</p>
                  <button
                    onClick={handleCreateRoute}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Create First Route
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {routes.map((route) => (
                    <div
                      key={route.id}
                      className="p-4 hover:bg-gray-50 cursor-pointer"
                      onClick={() => handleViewRoute(route.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3 flex-1">
                          <div
                            className="w-4 h-4 rounded-full border-2 border-white shadow"
                            style={{ backgroundColor: route.color }}
                          ></div>
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900">{route.name}</h4>
                            <p className="text-xs text-gray-500">
                              {route.coordinate_count} points •{' '}
                              {route.is_active ? (
                                <span className="text-green-600">Active</span>
                              ) : (
                                <span className="text-gray-400">Inactive</span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex space-x-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => handleToggleActive(route)}
                            className={`p-1 rounded text-xs ${
                              route.is_active
                                ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                                : 'bg-green-100 text-green-700 hover:bg-green-200'
                            }`}
                            title={route.is_active ? 'Deactivate' : 'Activate'}
                          >
                            {route.is_active ? '👁️‍🗨️' : '👁️'}
                          </button>
                          <button
                            onClick={() => handleEditRoute(route.id)}
                            className="p-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 text-xs"
                            title="Edit"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => handleDeleteRoute(route.id)}
                            className="p-1 bg-red-100 text-red-700 rounded hover:bg-red-200 text-xs"
                            title="Delete"
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side - Map */}
        <div className="bg-white rounded-lg shadow overflow-hidden" style={{ height: '600px' }}>
          <div className="h-full">
            <MapContainer
              center={[17.2518, -88.7713]} // Belize center
              zoom={13}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

              {isCreating && <MapClickHandler />}

              {/* Drawing route preview (when creating/editing) */}
              {isCreating && routeForm.coordinates.length > 0 && (
                <>
                  <Polyline
                    positions={routeForm.coordinates.map(coord => [coord.lat, coord.lng])}
                    color={routeForm.color}
                    weight={4}
                    opacity={0.7}
                  />
                  {routeForm.coordinates.map((coord, index) => (
                    <Marker
                      key={index}
                      position={[coord.lat, coord.lng]}
                      icon={createPointIcon(index, routeForm.coordinates.length)}
                    >
                      <Popup>
                        <div className="text-xs">
                          <p className="font-medium">
                            Point {index + 1}
                            {index === 0 && ' (Start)'}
                            {index === routeForm.coordinates.length - 1 && ' (End)'}
                          </p>
                          <p className="text-gray-600">
                            {coord.lat.toFixed(5)}, {coord.lng.toFixed(5)}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </>
              )}

              {/* Selected route preview */}
              {!isCreating && selectedRoute && (
                <>
                  <Polyline
                    positions={selectedRoute.coordinates.map(coord => [coord.lat, coord.lng])}
                    color={selectedRoute.color}
                    weight={4}
                    opacity={0.7}
                  />
                  {selectedRoute.coordinates.map((coord, index) => (
                    <Marker
                      key={index}
                      position={[coord.lat, coord.lng]}
                      icon={createPointIcon(index, selectedRoute.coordinates.length)}
                    >
                      <Popup>
                        <div className="text-xs">
                          <p className="font-medium">{selectedRoute.name}</p>
                          <p className="text-gray-600">
                            Point {index + 1} of {selectedRoute.coordinates.length}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </>
              )}

              {/* Stop markers when viewing/editing stops */}
              {isCreating && activeTab === 'stops' && routeForm.stops.length > 0 && (
                <>
                  {routeForm.stops.map((stop) => (
                    <Marker
                      key={stop.id}
                      position={[stop.position.lat, stop.position.lng]}
                      icon={createStopIcon(stop.sequence, routeForm.color)}
                    >
                      <Popup>
                        <div className="text-xs">
                          <p className="font-medium text-sm">{stop.name}</p>
                          {stop.description && (
                            <p className="text-gray-600 mt-1">{stop.description}</p>
                          )}
                          <p className="text-gray-500 mt-1">Stop #{stop.sequence}</p>
                          {stop.schedule && stop.schedule.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-gray-200">
                              <p className="font-medium mb-1">Schedule:</p>
                              {stop.schedule.map((sched, idx) => (
                                <div key={idx} className="text-xs bg-blue-50 px-2 py-1 rounded mb-1">
                                  {sched.time} - {sched.days.join(', ')}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </>
              )}

              {/* Temporary stop marker when adding new stop */}
              {isCreating && activeTab === 'stops' && isAddingStop && stopForm.position && (
                <Marker
                  position={[stopForm.position.lat, stopForm.position.lng]}
                  icon={createStopIcon(stopForm.sequence, routeForm.color)}
                >
                  <Popup>
                    <div className="text-xs">
                      <p className="font-medium">New Stop Position</p>
                      <p className="text-gray-600 mt-1">
                        {stopForm.position.lat.toFixed(5)}, {stopForm.position.lng.toFixed(5)}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              )}
            </MapContainer>
          </div>

          {/* Map Instructions */}
          {isCreating && (
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-white px-4 py-2 rounded-lg shadow-lg z-[1000]">
              <p className="text-sm text-gray-700">
                {activeTab === 'details' ? (
                  <>
                    <span className="font-medium">🖱️ Click on map</span> to add points to your route
                  </>
                ) : activeTab === 'stops' && isAddingStop ? (
                  <>
                    <span className="font-medium">📍 Click on map</span> to place stop on route
                  </>
                ) : (
                  <>
                    <span className="font-medium">🚏 View stops</span> on the map
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VanRouteManagement;
