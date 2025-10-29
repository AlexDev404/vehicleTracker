/*
 * Enhanced Route Subscription Form Component
 * 
 * FIXED VERSION - Resolves Leaflet icon and event errors
 * - Fixed icon creation for LocationPicker
 * - Proper component cleanup
 * - Enhanced error handling
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import axios from 'axios';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { API, APP_CONSTANTS, getCurrentLocation } from '../../utils/config';
import MapController from '../Map/MapController';

const API_URL = API || 'https://rideya.bz/api';

// Fix Leaflet default icons issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

/**
 * Create a custom pickup location icon
 */
const createPickupIcon = () => {
  return L.divIcon({
    html: `
      <div style="
        width: 24px;
        height: 24px;
        background-color: #8b5cf6;
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        position: relative;
      ">
        <div style="
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          color: white;
          font-size: 12px;
          font-weight: bold;
        ">📍</div>
      </div>
    `,
    className: 'custom-pickup-marker',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12]
  });
};

/**
 * Fixed LocationPicker Component
 */
const LocationPicker = ({ position, onLocationSelect }) => {
  const markerRef = useRef(null);

  // Handle map clicks to set location
  const MapClickHandler = () => {
    useMapEvents({
      click: (e) => {
        onLocationSelect(e.latlng);
      }
    });
    return null;
  };

  // Render marker if position is set
  if (!position) {
    return <MapClickHandler />;
  }

  return (
    <>
      <MapClickHandler />
      <Marker
        ref={markerRef}
        position={[position.lat, position.lng]}
        icon={createPickupIcon()}
        draggable={true}
        eventHandlers={{
          dragend: (e) => {
            const marker = e.target;
            const newPosition = marker.getLatLng();
            onLocationSelect(newPosition);
          }
        }}
      >
        {/* Popup removed to prevent events issues */}
      </Marker>
    </>
  );
};

/**
 * Autocomplete Input Component - Moved outside parent to prevent recreation
 */
const AutocompleteInput = React.memo(({ value, onChange, placeholder, label, required = false, exclude = null, processedTowns }) => {
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Memoize selected town to prevent unnecessary recalculations
  const selectedTown = useMemo(() => {
    return processedTowns.find(town => town.id === value);
  }, [value, processedTowns]);

  // Update input value when value prop changes
  useEffect(() => {
    if (selectedTown) {
      setInputValue(selectedTown.displayName);
    } else if (!inputValue || value === '') {
      setInputValue('');
    }
  }, [selectedTown, value]);

  // Memoize filtered towns based on input - Only start searching after 2 characters (lazy loading)
  const filteredTowns = useMemo(() => {
    if (!inputValue.trim() || inputValue.trim().length < 2) {
      // Don't show any results until user types at least 2 characters
      return [];
    }

    const searchTerm = inputValue.toLowerCase();
    return processedTowns
      .filter(town => {
        if (exclude && town.id === exclude) return false;
        return town.name.toLowerCase().includes(searchTerm) ||
               town.displayName.toLowerCase().includes(searchTerm) ||
               town.routes.some(route => route.toLowerCase().includes(searchTerm));
      })
      .sort((a, b) => {
        // Sort by relevance: exact matches first, then starts with, then contains
        const aName = a.name.toLowerCase();
        const bName = b.name.toLowerCase();
        const aExact = aName === searchTerm;
        const bExact = bName === searchTerm;
        const aStarts = aName.startsWith(searchTerm);
        const bStarts = bName.startsWith(searchTerm);

        if (aExact && !bExact) return -1;
        if (!aExact && bExact) return 1;
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return aName.localeCompare(bName);
      });
  }, [inputValue, processedTowns, exclude]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (inputRef.current && !inputRef.current.contains(event.target) &&
          dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
    // Only open dropdown if user has typed at least 2 characters
    setIsOpen(e.target.value.trim().length >= 2);
    if (!e.target.value.trim()) {
      onChange(''); // Clear selection if input is empty
    }
  };

  const handleTownSelect = (town) => {
    setInputValue(town.displayName);
    setIsOpen(false);
    onChange(town.id);
  };

  const handleInputFocus = () => {
    // Only open if user has already typed at least 2 characters
    if (inputValue.trim().length >= 2) {
      setIsOpen(true);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredTowns.length > 0) {
        handleTownSelect(filteredTowns[0]);
      }
    }
  };

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label} {required && '*'}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 pr-8"
          required={required}
          autoComplete="off"
        />
        <div className="absolute inset-y-0 right-0 flex items-center pr-2">
          <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && filteredTowns.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-[10010] w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto"
        >
          {filteredTowns.map(town => (
            <div
              key={town.id}
              onClick={() => handleTownSelect(town)}
              className="px-3 py-2 hover:bg-blue-50 cursor-pointer text-sm border-b border-gray-100 last:border-b-0"
            >
              <div className="font-medium text-gray-900">{town.name}</div>
              <div className="text-xs text-gray-500">{town.routes.join(', ')} Route{town.routes.length > 1 ? 's' : ''}</div>
            </div>
          ))}
        </div>
      )}

      {isOpen && filteredTowns.length === 0 && inputValue.trim() && inputValue.trim().length >= 2 && (
        <div
          ref={dropdownRef}
          className="absolute z-[10010] w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg p-3"
        >
          <div className="text-sm text-gray-500">No towns found matching "{inputValue}"</div>
        </div>
      )}
    </div>
  );
});

/**
 * Enhanced Route Subscription Form Component
 */
const EnhancedRouteSubscriptionForm = ({ subscription = null, onClose, onSubmit }) => {
  const [towns, setTowns] = useState([]);
  const [processedTowns, setProcessedTowns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mapCenter, setMapCenter] = useState(APP_CONSTANTS.MAP.BELIZE_CENTER);
  const [loadingLocation, setLoadingLocation] = useState(true);
  const mapRef = useRef(null);

  const [formData, setFormData] = useState({
    origin_town_id: '',
    destination_town_id: '',
    pickup_location: null,
    time_windows: [
      {
        start_time: '07:00',
        end_time: '09:00',
        is_enabled: true
      }
    ],
    days_of_week: {
      monday: true,
      tuesday: true,
      wednesday: true,
      thursday: true,
      friday: true,
      saturday: false,
      sunday: false
    },
    notification_preferences: {
      distance_miles: 1.0,
      estimated_arrival_time: null,
      notification_type: 'proximity',
      is_enabled: true,
      custom_message: '',
      sound_enabled: true,
      vibration_enabled: true
    },
    is_active: true
  });

  // Load towns on component mount
  useEffect(() => {
    loadTowns();
    
    if (subscription) {
      // EDITING: Use the subscription's saved data
      setFormData({
        ...subscription,
        // make shallow copies so we can edit without mutating parent state
        time_windows: [...subscription.time_windows],
        days_of_week: { ...subscription.days_of_week },
        notification_preferences: { ...subscription.notification_preferences },
      });

      if (subscription.pickup_location) {
        setMapCenter([
          subscription.pickup_location.lat,
          subscription.pickup_location.lng,
        ]);
      }
      setLoadingLocation(false); // No need to load location when editing
    } else {
      // CREATING: Get current location for new subscription
      initializeLocation();
    }
  }, [subscription]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        try {
          mapRef.current = null;
        } catch (error) {
          console.log('Map cleanup error:', error);
        }
      }
    };
  }, []);

  const isEditing = Boolean(subscription);
  
  const loadTowns = async () => {
    try {
      // public endpoint – no auth header needed
      const response = await axios.get(
        `${API_URL}/public/towns?is_active=true&sort_by=sequence_number`
      );
      setTowns(response.data);
    } catch (error) {
      console.error('Error loading towns:', error);
      setError('Failed to load towns. Using default list.');
      // Fallback to default towns with route names
      setTowns([
        { id: 'belize_city', name: 'Belize City', route_name: 'Northern', sequence_number: 1 },
        { id: 'orange_walk', name: 'Orange Walk', route_name: 'Northern', sequence_number: 2 },
        { id: 'corozal', name: 'Corozal', route_name: 'Northern', sequence_number: 3 },
        { id: 'san_ignacio', name: 'San Ignacio', route_name: 'Western', sequence_number: 4 },
        { id: 'dangriga', name: 'Dangriga', route_name: 'Coastal', sequence_number: 5 },
        { id: 'punta_gorda', name: 'Punta Gorda', route_name: 'Southern', sequence_number: 6 }
      ]);
    }
  };

  // Process towns to create unique list with route names in brackets
  useEffect(() => {
    if (towns.length > 0) {
      const townMap = new Map();

      towns.forEach(town => {
        const key = town.name;
        if (townMap.has(key)) {
          // If town already exists, combine routes
          const existing = townMap.get(key);
          const routes = new Set([...existing.routes, town.route_name]);
          townMap.set(key, {
            ...existing,
            routes: Array.from(routes),
            displayName: `${town.name} (${Array.from(routes).join(', ')})`
          });
        } else {
          // New town
          townMap.set(key, {
            ...town,
            routes: [town.route_name],
            displayName: `${town.name} (${town.route_name})`
          });
        }
      });

      setProcessedTowns(Array.from(townMap.values()).sort((a, b) => a.name.localeCompare(b.name)));
    }
  }, [towns]);

  const initializeLocation = async () => {
    try {
      setLoadingLocation(true);
      const currentLocation = await getCurrentLocation();
      setFormData(prev => ({
        ...prev,
        pickup_location: currentLocation
      }));
      setMapCenter([currentLocation.lat, currentLocation.lng]);
    } catch (error) {
      console.error('Failed to get current location:', error);
    } finally {
      setLoadingLocation(false);
    }
  };

  const handleLocationSelect = (latlng) => {
    setFormData(prev => ({
      ...prev,
      pickup_location: {
        lat: latlng.lat,
        lng: latlng.lng
      }
    }));
  };

  const resetToCurrentLocation = async () => {
    try {
      setLoadingLocation(true);
      const currentLocation = await getCurrentLocation();
      handleLocationSelect(currentLocation);
      setMapCenter([currentLocation.lat, currentLocation.lng]);
    } catch (error) {
      console.error('Failed to get current location:', error);
      alert('Unable to access your current location. Please select manually on the map.');
    } finally {
      setLoadingLocation(false);
    }
  };

  const handleTownChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleTimeWindowChange = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      time_windows: prev.time_windows.map((tw, i) => 
        i === index ? { ...tw, [field]: value } : tw
      )
    }));
  };

  const addTimeWindow = () => {
    setFormData(prev => ({
      ...prev,
      time_windows: [
        ...prev.time_windows,
        {
          start_time: '17:00',
          end_time: '19:00',
          is_enabled: true
        }
      ]
    }));
  };

  const removeTimeWindow = (index) => {
    if (formData.time_windows.length > 1) {
      setFormData(prev => ({
        ...prev,
        time_windows: prev.time_windows.filter((_, i) => i !== index)
      }));
    }
  };

  const handleDayChange = (day, checked) => {
    setFormData(prev => ({
      ...prev,
      days_of_week: {
        ...prev.days_of_week,
        [day]: checked
      }
    }));
  };

  const handleNotificationChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      notification_preferences: {
        ...prev.notification_preferences,
        [field]: value
      }
    }));
  };

  const calculateEstimatedArrival = (distance) => {
    const avgSpeed = 25; // mph
    const timeHours = distance / avgSpeed;
    const timeMinutes = Math.round(timeHours * 60);
    return Math.max(1, timeMinutes);
  };

  const handleDistancePreset = (preset) => {
    const distance = parseFloat(preset);
    const eta = calculateEstimatedArrival(distance);
    
    handleNotificationChange('distance_miles', distance);
    handleNotificationChange('estimated_arrival_time', eta);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validation
    if (!formData.origin_town_id) {
      setError('Please select an origin town');
      setLoading(false);
      return;
    }

    if (!formData.destination_town_id) {
      setError('Please select a destination town');
      setLoading(false);
      return;
    }

    if (formData.origin_town_id === formData.destination_town_id) {
      setError('Origin and destination towns cannot be the same');
      setLoading(false);
      return;
    }

    if (!formData.pickup_location) {
      setError('Please select a pickup location on the map');
      setLoading(false);
      return;
    }

    // Check if at least one day is selected
    const selectedDays = Object.values(formData.days_of_week).some(day => day);
    if (!selectedDays) {
      setError('Please select at least one day of the week');
      setLoading(false);
      return;
    }

    // Check if at least one time window is enabled
    const enabledTimeWindows = formData.time_windows.filter(tw => tw.is_enabled);
    if (enabledTimeWindows.length === 0) {
      setError('Please enable at least one time window');
      setLoading(false);
      return;
    }

    try {
      // Calculate ETA if not set
      if (!formData.notification_preferences.estimated_arrival_time) {
        const eta = calculateEstimatedArrival(formData.notification_preferences.distance_miles);
        formData.notification_preferences.estimated_arrival_time = eta;
      }

      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      if (isEditing) {
        // UPDATE
        await axios.put(
          `${API_URL}/enhanced-subscriptions/${subscription.id}`,
          formData,
          { headers }
        );
        alert('Subscription updated successfully.');
      } else {
        // CREATE
        await axios.post(
          `${API_URL}/enhanced-subscriptions/`,
          formData,
          { headers }
        );
        alert(
          'Enhanced route subscription created! You will receive notifications when buses approach your pickup location.'
        );
      }
      onSubmit();
    } catch (error) {
      setError(error.response?.data?.detail || 'Failed to create enhanced subscription');
    } finally {
      setLoading(false);
    }
  };

  const getTownName = (townId) => {
    const town = processedTowns.find(t => t.id === townId);
    return town ? town.name : 'Unknown Town';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000] p-4">
      <div className="bg-white rounded-lg p-6 max-w-6xl w-full max-h-screen overflow-y-auto">
        <h3 className="text-2xl font-bold text-gray-900 mb-6">Enhanced Route Subscription</h3>
        
        {/* Information Notice */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h4 className="font-semibold text-blue-800 mb-2">🚌 Enhanced Notifications</h4>
          <p className="text-sm text-blue-700">
            Set up smart notifications for buses traveling from your origin town to your destination.
            Configure your travel schedule and get notified when buses are approaching your pickup location.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            
            {/* Left Column - Form Fields */}
            <div className="space-y-6">
              
              {/* Route Selection */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Route Selection</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <AutocompleteInput
                    value={formData.origin_town_id}
                    onChange={(value) => handleTownChange('origin_town_id', value)}
                    placeholder="Type at least 2 characters to search..."
                    label="Where do buses come from?"
                    required={true}
                    exclude={formData.destination_town_id}
                    processedTowns={processedTowns}
                  />

                  <AutocompleteInput
                    value={formData.destination_town_id}
                    onChange={(value) => handleTownChange('destination_town_id', value)}
                    placeholder="Type at least 2 characters to search..."
                    label="Where are you heading?"
                    required={true}
                    exclude={formData.origin_town_id}
                    processedTowns={processedTowns}
                  />
                </div>

                {formData.origin_town_id && formData.destination_town_id && (
                  <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-md">
                    <p className="text-sm text-green-700">
                      <strong>Route:</strong> {getTownName(formData.origin_town_id)} → {getTownName(formData.destination_town_id)}
                    </p>
                  </div>
                )}
              </div>

              {/* Travel Schedule */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-gray-800 mb-4">When do you usually travel?</h4>
                
                {/* Time Windows */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Time Windows
                  </label>
                  
                  {formData.time_windows.map((timeWindow, index) => (
                    <div key={index} className="flex items-center space-x-3 mb-3 p-3 border border-gray-200 rounded-md">
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          checked={timeWindow.is_enabled}
                          onChange={(e) => handleTimeWindowChange(index, 'is_enabled', e.target.checked)}
                          className="mr-2"
                        />
                        <span className="text-sm text-gray-600">From</span>
                      </div>
                      
                      <input
                        type="time"
                        value={timeWindow.start_time}
                        onChange={(e) => handleTimeWindowChange(index, 'start_time', e.target.value)}
                        className="px-2 py-1 border border-gray-300 rounded text-sm"
                        disabled={!timeWindow.is_enabled}
                      />
                      
                      <span className="text-sm text-gray-600">to</span>
                      
                      <input
                        type="time"
                        value={timeWindow.end_time}
                        onChange={(e) => handleTimeWindowChange(index, 'end_time', e.target.value)}
                        className="px-2 py-1 border border-gray-300 rounded text-sm"
                        disabled={!timeWindow.is_enabled}
                      />
                      
                      {formData.time_windows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTimeWindow(index)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                  
                  <button
                    type="button"
                    onClick={addTimeWindow}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    + Add Time Window
                  </button>
                </div>

                {/* Days of Week */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Days of Week
                  </label>
                  <div className="grid grid-cols-4 md:grid-cols-7 gap-2">
                    {Object.entries(formData.days_of_week).map(([day, checked]) => (
                      <label key={day} className="flex items-center text-sm">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => handleDayChange(day, e.target.checked)}
                          className="mr-1"
                        />
                        <span className="capitalize">{day.slice(0, 3)}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Notification Preferences */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Notification Settings</h4>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      When should we notify you?
                    </label>
                    
                    {/* Distance Presets */}
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
                      {[
                        { distance: 0.5, label: '0.5 mi (~1 min)' },
                        { distance: 1.0, label: '1 mi (~3 min)' },
                        { distance: 2.0, label: '2 mi (~5 min)' },
                        { distance: 3.0, label: '3 mi (~7 min)' },
                        { distance: 5.0, label: '5 mi (~12 min)' },
                        { distance: 'custom', label: 'Custom' }
                      ].map((preset) => (
                        <button
                          key={preset.distance}
                          type="button"
                          onClick={() => preset.distance !== 'custom' && handleDistancePreset(preset.distance)}
                          className={`px-3 py-2 text-xs border rounded-md transition-colors ${
                            formData.notification_preferences.distance_miles === preset.distance
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    {/* Custom Distance */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Distance (miles)</label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="50"
                          value={formData.notification_preferences.distance_miles}
                          onChange={(e) => {
                            const distance = parseFloat(e.target.value);
                            handleNotificationChange('distance_miles', distance);
                            handleNotificationChange('estimated_arrival_time', calculateEstimatedArrival(distance));
                          }}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Est. Arrival (min)</label>
                        <input
                          type="number"
                          min="1"
                          value={formData.notification_preferences.estimated_arrival_time || ''}
                          onChange={(e) => handleNotificationChange('estimated_arrival_time', parseInt(e.target.value) || null)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                          placeholder="Auto"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Custom Message (Optional)
                    </label>
                    <input
                      type="text"
                      value={formData.notification_preferences.custom_message}
                      onChange={(e) => handleNotificationChange('custom_message', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                      placeholder="Your bus is approaching!"
                      maxLength={200}
                    />
                  </div>

                  <div className="flex items-center space-x-6">
                    <label className="flex items-center text-sm">
                      <input
                        type="checkbox"
                        checked={formData.notification_preferences.sound_enabled}
                        onChange={(e) => handleNotificationChange('sound_enabled', e.target.checked)}
                        className="mr-2"
                      />
                      Sound alerts
                    </label>
                    
                    <label className="flex items-center text-sm">
                      <input
                        type="checkbox"
                        checked={formData.notification_preferences.vibration_enabled}
                        onChange={(e) => handleNotificationChange('vibration_enabled', e.target.checked)}
                        className="mr-2"
                      />
                      Vibration
                    </label>
                  </div>
                </div>
              </div>

              {/* Location Controls */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Pickup Location</h4>
                
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={resetToCurrentLocation}
                    disabled={loadingLocation}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {loadingLocation ? 'Getting Location...' : '📍 Use Current Location'}
                  </button>
                  
                  {formData.pickup_location && (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                      <h5 className="font-medium text-green-800 mb-1">Selected Pickup Location:</h5>
                      <p className="text-sm text-green-700 font-mono">
                        {formData.pickup_location.lat.toFixed(6)}, {formData.pickup_location.lng.toFixed(6)}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Error Display */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                  {typeof error === 'string' 
                    ? error 
                    : error.detail 
                      ? Array.isArray(error.detail)
                        ? error.detail.map((err, idx) => <div key={idx}>{err.msg}</div>)
                        : error.detail
                      : JSON.stringify(error)
                  }
                </div>
              )}

              {/* Form Buttons */}
              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 bg-gray-300 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !formData.pickup_location}
                  className="flex-1 bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
                >
                  {loading
                    ? isEditing ? 'Updating…' : 'Creating…'
                    : isEditing ? 'Update Subscription' : 'Create Subscription'}
                </button>
              </div>
            </div>

            {/* Right Column - Interactive Map */}
            <div>
              <h4 className="text-lg font-semibold text-gray-800 mb-4">
                Select your pickup location on the map *
              </h4>
              
              {/* Map Instructions */}
              <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-sm text-yellow-700">
                  <strong>📍 Click anywhere on the map</strong> to set your pickup location. 
                  The purple marker shows where you'll receive notifications.
                </p>
              </div>

              {/* Interactive Map */}
              <div className="rounded-lg overflow-hidden shadow-lg border" style={{ height: '500px' }}>
                <MapContainer 
                  ref={mapRef}
                  center={mapCenter} 
                  zoom={13} 
                  style={{ height: '100%', width: '100%' }}
                  key={`modal-map-${mapCenter[0]}-${mapCenter[1]}`}
                  whenCreated={(mapInstance) => {
                    // Ensure proper initialization of positioning properties
                    try {
                      const container = mapInstance.getContainer();
                      if (container && !container._leaflet_pos) {
                        container._leaflet_pos = { x: 0, y: 0 };
                      }
                      
                      // Force initial size calculation
                      setTimeout(() => {
                        try {
                          mapInstance.invalidateSize();
                        } catch (error) {
                          console.warn('Modal map invalidateSize failed:', error);
                        }
                      }, 100);
                    } catch (error) {
                      console.warn('Modal map initialization warning:', error);
                    }
                  }}
                >
                  {/* Only use MapController if we need to change the center, not on initial render */}
                  {!loadingLocation && (
                    <MapController center={mapCenter} zoom={13} />
                  )}
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />
                  
                  <LocationPicker
                    position={formData.pickup_location}
                    onLocationSelect={handleLocationSelect}
                  />
                </MapContainer>
              </div>

              {/* Map Legend */}
              <div className="mt-3 text-xs text-gray-600">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-purple-500 rounded-full mr-2"></div>
                    <span>Your pickup location</span>
                  </div>
                  <div className="flex items-center">
                    <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                    <span>Click to place marker</span>
                  </div>
                </div>
              </div>

              {/* Subscription Preview */}
              {formData.origin_town_id && formData.destination_town_id && formData.pickup_location && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h5 className="font-medium text-blue-800 mb-2">📋 Subscription Preview</h5>
                  <div className="text-sm text-blue-700 space-y-1">
                    <p><strong>Route:</strong> {getTownName(formData.origin_town_id)} → {getTownName(formData.destination_town_id)}</p>
                    <p><strong>Time Windows:</strong> {formData.time_windows.filter(tw => tw.is_enabled).length} active</p>
                    <p><strong>Days:</strong> {Object.entries(formData.days_of_week).filter(([_, checked]) => checked).map(([day, _]) => day.slice(0, 3)).join(', ')}</p>
                    <p><strong>Notification:</strong> {formData.notification_preferences.distance_miles} miles ({formData.notification_preferences.estimated_arrival_time || calculateEstimatedArrival(formData.notification_preferences.distance_miles)} min ETA)</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EnhancedRouteSubscriptionForm;