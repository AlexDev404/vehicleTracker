/*
 * Enhanced Buses View Component
 * 
 * Public transportation monitoring interface with enhanced features:
 * - Real-time bus location tracking
 * - Click-to-map navigation functionality  
 * - Enhanced bus information display with mobile-friendly design
 * - Route information and statistics
 * - Visual indicators for bus status and GPS tracking
 * 
 * FEATURES TO EDIT:
 * - Bus information display: Modify bus card layout in BusCard component
 * - Route information: Update route details in RouteCard component
 * - Click behavior: Customize onBusClick functionality
 * - Statistics: Add/remove bus statistics in the dashboard
 * 
 * LOCATION IN CODE: Search for "BusesView" function
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { getTimeSinceUpdate } from '../../utils/config';

// Handle API URL configuration - ensure /api path is included
const getApiUrl = () => {
  const baseUrl = process.env.REACT_APP_BACKEND_URL || 'https://rideya.bz';
  // If baseUrl already ends with /api, don't add it again
  if (baseUrl.endsWith('/api')) {
    return baseUrl;
  }
  // Otherwise, add /api to the end
  return `${baseUrl}/api`;
};

const API_URL = getApiUrl();

/**
 * Convert km/h to mph
 * @param {number} kmh - Speed in kilometers per hour
 * @returns {number} Speed in miles per hour (rounded to 1 decimal place)
 */
const kmhToMph = (kmh) => {
  if (!kmh) return 0;
  return Math.round(kmh * 0.621371 * 10) / 10;
};

/**
 * Check if a bus or van should be hidden due to inactivity (1+ hour)
 * @param {Object} vehicle - Vehicle object
 * @returns {boolean} True if vehicle should be hidden
 */
const shouldHideInactiveBusOrVan = (vehicle) => {
  // Only apply to buses and vans
  if (vehicle.vehicle_type !== 'bus' && vehicle.vehicle_type !== 'van') {
    return false;
  }

  if (!vehicle.last_updated) return false;

  const now = new Date();
  let updateTime;

  if (typeof vehicle.last_updated === 'string') {
    if (vehicle.last_updated.endsWith('Z')) {
      updateTime = new Date(vehicle.last_updated);
    } else if (vehicle.last_updated.includes('+00:00')) {
      updateTime = new Date(vehicle.last_updated);
    } else if (vehicle.last_updated.includes('T')) {
      updateTime = new Date(vehicle.last_updated + 'Z');
    } else {
      updateTime = new Date(vehicle.last_updated);
    }
  } else {
    updateTime = new Date(vehicle.last_updated);
  }

  if (isNaN(updateTime.getTime())) return false;

  const diffMilliseconds = now.getTime() - updateTime.getTime();
  const diffMinutes = Math.floor(diffMilliseconds / (1000 * 60));

  // Hide if inactive for 60+ minutes (1 hour)
  return diffMinutes >= 60;
};

/**
 * Individual Bus Card Component
 * Displays detailed bus information with click-to-map functionality
 */
const BusCard = ({ bus, onBusClick }) => {
  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    // console.log('Bus card clicked:', bus);
    if (bus.last_location && onBusClick) {
      // console.log('Calling onBusClick with bus:', bus);
      onBusClick(bus);
    } else {
      console.log('Bus has no location or onBusClick is missing');
    }
  };

  return (
    <div
      onClick={handleClick}
      className={`border rounded-lg p-4 transition-all duration-200 ${bus.last_location
        ? 'hover:shadow-lg hover:scale-105 cursor-pointer bg-green-50 border-green-200'
        : 'bg-gray-50 border-gray-200 cursor-not-allowed'
        }`}
      style={{ cursor: bus.last_location ? 'pointer' : 'not-allowed' }}
    >
      {/* Bus Header */}
      <div className="flex justify-between items-start mb-3">
        <h4 className="font-semibold text-lg text-gray-900">
          {bus.make} {bus.model}
        </h4>
        <div className="flex flex-col items-end space-y-1">
          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full font-medium">
            🚌 Public Bus
          </span>
          {bus.last_location ? (
            <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
              📍 Live Tracking
            </span>
          ) : (
            <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
              📍 Offline
            </span>
          )}
        </div>
      </div>

      {/* Bus Details */}
      <div className="space-y-2 text-sm text-gray-600">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="font-medium text-gray-800">License:</p>
            <p className="font-mono">{bus.license_plate}</p>
          </div>
          <div>
            <p className="font-medium text-gray-800">Color:</p>
            <p>{bus.color}</p>
          </div>
        </div>

        {/* Location and Status Information */}
        {bus.last_location ? (
          <div className="pt-2 border-t border-green-200">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="font-medium text-gray-800">Location:</p>
                <p className="text-xs font-mono">
                  {bus.last_location.latitude?.toFixed(4)}, {bus.last_location.longitude?.toFixed(4)}
                </p>
              </div>
              <div>
                <p className="font-medium text-gray-800">Last Update:</p>
                <p className="text-xs">{getTimeSinceUpdate(bus.last_updated)}</p>
              </div>
            </div>

            {/* Speed Information */}
            {bus.last_location.speed && (
              <div className="mt-2">
                <p className="font-medium text-gray-800">Current Speed:</p>
                <p className="text-sm font-semibold text-blue-600">
                  {kmhToMph(bus.last_location.speed)} mph
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="pt-2 border-t border-gray-200">
            <p className="text-sm text-gray-500 italic">
              📴 Bus is currently offline or not transmitting GPS data
            </p>
          </div>
        )}

        {/* Update Frequency */}
        <div className="pt-2 border-t border-gray-200">
          <p className="font-medium text-gray-800">Update Frequency:</p>
          <p className="text-xs">{bus.update_frequency} seconds</p>
        </div>
      </div>

      {/* Click Action Indicator */}
      {bus.last_location && (
        <div className="mt-3 pt-3 border-t border-green-200">
          <p className="text-xs text-green-600 font-medium flex items-center">
            <span className="mr-2">🗺️</span>
            Click to track on map
          </p>
        </div>
      )}
    </div>
  );
};

/**
 * Route Card Component
 * Displays bus route information and associated buses
 */
const RouteCard = ({ route, buses = [] }) => {
  // Buses are already filtered by parent component
  const safeBuses = buses || [];
  const safeVehicleIds = route.vehicle_ids || [];
  const safeScheduleTimes = route.schedule_times || [];
  const safeRoutePoints = route.route_points || [];

  const routeBuses = safeBuses.filter(bus => safeVehicleIds.includes(bus.id));
  const activeBuses = routeBuses.filter(bus => {
    // Filter out buses without location
    if (!bus.last_location) return false;
    // Filter out inactive buses/vans (1+ hour)
    if (shouldHideInactiveBusOrVan(bus)) return false;
    return true;
  });

  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow">
      {/* Route Header */}
      <div className="flex justify-between items-start mb-3">
        <h4 className="font-semibold text-lg text-gray-900">{route.name}</h4>
        <span className={`px-2 py-1 text-xs rounded-full ${route.is_active
          ? 'bg-green-100 text-green-800'
          : 'bg-red-100 text-red-800'
          }`}>
          {route.is_active ? '✅ Active' : '❌ Inactive'}
        </span>
      </div>

      {/* Route Description */}
      <p className="text-sm text-gray-600 mb-3">{route.description}</p>

      {/* Route Statistics */}
      <div className="space-y-2 text-xs text-gray-500">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="font-medium text-gray-700">Schedule:</p>
            <p>{safeScheduleTimes.length > 0 ? safeScheduleTimes.join(', ') : 'No schedule set'}</p>
          </div>
          <div>
            <p className="font-medium text-gray-700">Total Buses:</p>
            <p>{safeVehicleIds.length}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="font-medium text-gray-700">Active Buses:</p>
            <p className="text-green-600 font-semibold">{activeBuses.length}</p>
          </div>
          <div>
            <p className="font-medium text-gray-700">Route Points:</p>
            <p>{safeRoutePoints.length} stops</p>
          </div>
        </div>
      </div>

      {/* Active Buses List */}
      {activeBuses.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-xs font-medium text-gray-700 mb-2">Currently Active Buses:</p>
          <div className="flex flex-wrap gap-1">
            {activeBuses.map(bus => (
              <span
                key={bus.id}
                className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
              >
                {bus.license_plate}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Bus Schedule Card Component
 * Displays bus schedule information from bus owners in a compact, scannable format
 */
const BusScheduleCard = ({ schedule, towns = [] }) => {
  const getTownName = (townId) => {
    const town = towns.find(t => t.id === townId);
    return town ? town.name : 'Unknown Town';
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    // Convert 24-hour time to 12-hour format
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const getActiveDays = () => {
    if (!schedule.days_of_week) return [];
    return Object.entries(schedule.days_of_week)
      .filter(([_, active]) => active)
      .map(([day, _]) => day.charAt(0).toUpperCase() + day.slice(1, 3));
  };

  const activeDays = getActiveDays();

  return (
    <div className="border rounded-lg overflow-hidden hover:shadow-lg transition-shadow bg-white border-orange-300">
      {/* Compact Header Bar */}
      <div className="bg-gradient-to-r from-orange-500 to-orange-400 px-4 py-2 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <span className="text-2xl">🚌</span>
          <div>
            <h4 className="font-bold text-white text-lg leading-tight">{schedule.company_name}</h4>
            <p className="text-orange-100 text-xs">{schedule.route_name}</p>
          </div>
        </div>
        <span className={`px-3 py-1 text-xs rounded-full font-bold ${schedule.service_type === 'Express'
          ? 'bg-red-600 text-white shadow-md'
          : 'bg-blue-600 text-white shadow-md'
          }`}>
          {schedule.service_type}
        </span>
      </div>

      {/* Main Content - Compact Grid Layout */}
      <div className="p-4">
        {/* Route & Times - Most Important Info */}
        <div className="grid grid-cols-3 gap-3 mb-3 pb-3 border-b border-gray-200">
          <div className="col-span-2">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Route</p>
            <div className="flex items-center">
              <span className="font-bold text-gray-900">{getTownName(schedule.origin_town_id)}</span>
              <span className="mx-2 text-orange-500 text-lg">→</span>
              <span className="font-bold text-gray-900">{getTownName(schedule.destination_town_id)}</span>
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Time</p>
            <div className="font-bold text-blue-600 text-sm">
              {formatTime(schedule.depart_time)}
              <span className="text-gray-400 mx-1">-</span>
              {formatTime(schedule.arrive_time)}
            </div>
          </div>
        </div>

        {/* Operating Days - Inline Badges */}
        <div className="mb-3 pb-3 border-b border-gray-200">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Operating Days</p>
          <div className="flex flex-wrap gap-1">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => {
              const isActive = activeDays.includes(day);
              return (
                <span
                  key={day}
                  className={`px-2 py-1 text-xs rounded font-medium ${isActive
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-100 text-gray-400'
                    }`}
                >
                  {day}
                </span>
              );
            })}
          </div>
        </div>

        {/* Intermediate Stops - Condensed */}
        {schedule.stops && schedule.stops.length > 0 && (
          <div className="mb-3 pb-3 border-b border-gray-200">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">
              Stops ({schedule.stops.length})
            </p>
            <div className="flex flex-wrap gap-1 text-xs">
              {schedule.stops.map((stop, index) => (
                <span
                  key={index}
                  className="inline-flex items-center bg-yellow-50 border border-yellow-200 rounded px-2 py-1"
                >
                  <span className="font-medium text-gray-700">{getTownName(stop.town_id)}</span>
                  <span className="text-yellow-600 ml-1 text-xs">{formatTime(stop.arrival_time)}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Info Row - Fare, Capacity, Contact */}
        <div className="grid grid-cols-3 gap-3 text-center">
          {schedule.fare_price && (
            <div className="bg-green-50 rounded-lg p-2">
              <p className="text-xs text-gray-500 mb-1">Fare</p>
              <p className="text-lg font-bold text-green-600">${schedule.fare_price}</p>
            </div>
          )}
          {schedule.bus_capacity && (
            <div className="bg-blue-50 rounded-lg p-2">
              <p className="text-xs text-gray-500 mb-1">Capacity</p>
              <p className="text-lg font-bold text-blue-600">{schedule.bus_capacity}</p>
            </div>
          )}
          {(schedule.contact_phone || schedule.contact_email) && (
            <div className="bg-purple-50 rounded-lg p-2">
              <p className="text-xs text-gray-500 mb-1">Contact</p>
              <div className="space-y-0.5">
                {schedule.contact_phone && (
                  <p className="text-xs font-medium text-purple-600">📞 {schedule.contact_phone}</p>
                )}
                {schedule.contact_email && (
                  <p className="text-xs font-medium text-purple-600 truncate" title={schedule.contact_email}>
                    ✉️ {schedule.contact_email.split('@')[0]}@...
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Special Notes - Collapsible */}
        {schedule.special_notes && (
          <div className="mt-3 pt-3 border-t border-gray-200">
            <div className="bg-blue-50 border-l-4 border-blue-400 p-2 rounded">
              <p className="text-xs text-blue-900">
                <span className="font-semibold">ℹ️ Note:</span> {schedule.special_notes}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Enhanced Buses View Component
 * Public transportation monitoring with click-to-map functionality
 *
 * NOTE: This component fetches its own data on mount and does NOT auto-update
 * to avoid triggering intensive filtering calculations repeatedly.
 */
const BusesView = ({ buses = [], routes = [], onBusClick }) => {
  // Local state for buses and routes (fetched once on mount, no auto-update)
  const [localBuses, setLocalBuses] = useState([]);
  const [localRoutes, setLocalRoutes] = useState([]);

  // Route filtering state
  const [towns, setTowns] = useState([]);
  const [routeNames, setRouteNames] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState('');
  const [originTown, setOriginTown] = useState('');
  const [destinationTown, setDestinationTown] = useState('');
  const [filteredBuses, setFilteredBuses] = useState([]);
  const [filteredRoutes, setFilteredRoutes] = useState([]);
  const [busSchedules, setBusSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState(null);

  // Collapsible notification state
  const [isScheduleInfoCollapsed, setIsScheduleInfoCollapsed] = useState(() => {
    // Load from localStorage, default to false (not collapsed)
    const saved = localStorage.getItem('busScheduleInfoCollapsed');
    return saved === 'true';
  });

  // Save collapse state to localStorage
  useEffect(() => {
    localStorage.setItem('busScheduleInfoCollapsed', isScheduleInfoCollapsed.toString());
  }, [isScheduleInfoCollapsed]);

  // Load all data ONCE on component mount - NO AUTO-UPDATE to prevent consecutive calculations
  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      try {
        await Promise.all([
          loadBusesOnce(),
          loadRoutesOnce(),
          loadTowns(),
          loadRouteNames(),
          loadBusSchedules()
        ]);
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, []); // Empty dependency array - only run once on mount

  // Update filtered data when filter selection changes (NOT when data changes)
  useEffect(() => {
    if (!loading && localBuses.length > 0) {
      filterData();
      // Reset to page 1 and reload schedules when filters change
      setCurrentPage(1);
      loadBusSchedules(1);
    }
  }, [selectedRoute, originTown, destinationTown, loading]); // Removed busSchedules dependency

  // Reload schedules when page changes
  useEffect(() => {
    if (!loading) {
      loadBusSchedules(currentPage);
    }
  }, [currentPage]);

  // Fetch buses once (no auto-update)
  const loadBusesOnce = async () => {
    try {
      const response = await axios.get(`${API_URL}/vehicles/public?vehicle_type=bus`);
      setLocalBuses(response.data || []);
    } catch (error) {
      console.error('Error loading buses:', error);
      setLocalBuses([]);
    }
  };

  // Fetch routes once (no auto-update)
  const loadRoutesOnce = async () => {
    try {
      const response = await axios.get(`${API_URL}/bus-routes`);
      setLocalRoutes(response.data || []);
    } catch (error) {
      console.error('Error loading routes:', error);
      setLocalRoutes([]);
    }
  };

  const loadTowns = async () => {
    try {
      const response = await axios.get(`${API_URL}/public/towns?is_active=true&sort_by=sequence_number`);
      setTowns(response.data);
    } catch (error) {
      console.error('Error loading towns:', error);
      // Fallback to default towns
      setTowns([
        { id: 'belize_city', name: 'Belize City', sequence_number: 1 },
        { id: 'orange_walk', name: 'Orange Walk', sequence_number: 2 },
        { id: 'corozal', name: 'Corozal', sequence_number: 3 },
        { id: 'san_ignacio', name: 'San Ignacio', sequence_number: 4 },
        { id: 'dangriga', name: 'Dangriga', sequence_number: 5 },
        { id: 'punta_gorda', name: 'Punta Gorda', sequence_number: 6 }
      ]);
    }
  };

  const loadRouteNames = async () => {
    try {
      const response = await axios.get(`${API_URL}/public/towns/routes/names`);
      const routeNames = response.data.route_names || [];
      setRouteNames(routeNames);
    } catch (error) {
      console.error('Error loading route names:', error);
      setRouteNames([]);
    }
  };

  const getTownsForRoute = (routeName) => {
    return towns.filter(town => town.route_name === routeName);
  };

  /**
   * Check if a bus schedule is still valid based on current Belize time
   * @param {Object} schedule - Bus schedule object
   * @param {string} originTownId - Selected origin town ID (may be intermediate stop)
   * @param {string} destinationTownId - Selected destination town ID (may be intermediate stop)
   * @returns {boolean} - True if schedule hasn't passed yet
   */
  const isScheduleStillActive = (schedule, originTownId, destinationTownId) => {
    // Get current time in Belize (UTC-6)
    const now = new Date();
    const belizeTime = new Date(now.getTime() - (6 * 60 * 60 * 1000)); // Subtract 6 hours for UTC-6
    const currentHours = belizeTime.getUTCHours();
    const currentMinutes = belizeTime.getUTCMinutes();
    const currentTimeInMinutes = currentHours * 60 + currentMinutes;

    // Find the arrival time at the destination
    let destinationArrivalTime = null;
    let originDepartureTime = null;

    // Check if destination is the final destination
    if (destinationTownId === schedule.destination_town_id) {
      destinationArrivalTime = schedule.arrive_time;
    } else {
      // Check if destination is an intermediate stop
      const destStop = schedule.stops?.find(stop => stop.town_id === destinationTownId);
      if (destStop) {
        destinationArrivalTime = destStop.arrival_time;
      }
    }

    // Check if origin is the origin town
    if (originTownId === schedule.origin_town_id) {
      originDepartureTime = schedule.depart_time;
    } else {
      // Check if origin is an intermediate stop
      const originStop = schedule.stops?.find(stop => stop.town_id === originTownId);
      if (originStop) {
        originDepartureTime = originStop.arrival_time;
      }
    }

    // If we can't find the destination time, don't filter it out (show it)
    if (!destinationArrivalTime) {
      return true;
    }

    // Parse the destination arrival time
    const [destHours, destMinutes] = destinationArrivalTime.split(':').map(Number);
    const destTimeInMinutes = destHours * 60 + destMinutes;

    // If origin is specified, check if current time is before the origin departure
    // This handles cases where user wants to catch the bus at an intermediate stop
    if (originDepartureTime && originTownId && destinationTownId) {
      const [originHours, originMinutes] = originDepartureTime.split(':').map(Number);
      const originTimeInMinutes = originHours * 60 + originMinutes;

      // Show schedule only if current time is before the destination arrival
      // This means the bus hasn't reached the destination yet
      return currentTimeInMinutes < destTimeInMinutes;
    }

    // If only filtering by destination, check if it hasn't arrived yet
    if (destinationTownId && !originTownId) {
      return currentTimeInMinutes < destTimeInMinutes;
    }

    // Default: show the schedule
    return currentTimeInMinutes < destTimeInMinutes;
  };

  const loadBusSchedules = async (page = 1) => {
    try {
      // Build query parameters for pagination and filtering
      const params = new URLSearchParams();
      params.append('page', page);
      params.append('limit', 10); // 10 schedules per page

      if (selectedRoute) {
        params.append('route_name', selectedRoute);
      }
      if (originTown) {
        params.append('origin_town_id', originTown);
      }
      if (destinationTown) {
        params.append('destination_town_id', destinationTown);
      }

      // Get paginated active bus schedules from all bus owners
      const response = await axios.get(`${API_URL}/bus-schedules/public/active?${params.toString()}`);

      // Handle new paginated response format
      if (response.data.schedules && response.data.pagination) {
        setBusSchedules(response.data.schedules);
        setPaginationMeta(response.data.pagination);
      } else {
        // Fallback for old format
        setBusSchedules(response.data);
        setPaginationMeta(null);
      }
    } catch (error) {
      console.error('Error loading bus schedules:', error);
      // Fallback - try the original endpoint or set empty array
      try {
        const fallbackResponse = await axios.get(`${API_URL}/bus-schedules/public/all`);
        setBusSchedules(fallbackResponse.data);
        setPaginationMeta(null);
      } catch {
        setBusSchedules([]);
        setPaginationMeta(null);
      }
    }
  };

  const filterData = async () => {
    // If filters are applied, use the backend filtering API
    if (selectedRoute || originTown || destinationTown) {
      setFilterLoading(true);
      try {
        // Build query parameters
        const params = new URLSearchParams();
        if (selectedRoute) params.append('route_name', selectedRoute);
        if (originTown) params.append('origin_town_id', originTown);
        if (destinationTown) params.append('destination_town_id', destinationTown);
        params.append('direction', 'forward'); // Default direction

        // console.log('🚌 Filtering buses with params:', {
        //   route: selectedRoute,
        //   origin: originTown,
        //   destination: destinationTown,
        //   url: `${API_URL}/vehicles/public/filtered?${params.toString()}`
        // });

        // Call the position-based filtering API
        const response = await axios.get(`${API_URL}/vehicles/public/filtered?${params.toString()}`);

        // console.log('📦 Backend returned buses:', response.data.length, 'buses');
        // response.data.forEach(bus => {
        //   console.log(`  - ${bus.license_plate}: ${bus.make} ${bus.model}`, bus.last_location ? '✅ Has GPS' : '❌ No GPS');
        // });

        // Filter out inactive buses/vans (1+ hour)
        const beforeInactiveFilter = response.data.length;
        const activeBuses = response.data.filter(bus => {
          const isInactive = shouldHideInactiveBusOrVan(bus);
          if (isInactive) {
            console.log(`⏰ Filtering out inactive bus: ${bus.license_plate}`);
          }
          return !isInactive;
        });

        // console.log(`✅ Active buses after filtering: ${activeBuses.length} (removed ${beforeInactiveFilter - activeBuses.length} inactive)`);

        setFilteredBuses(activeBuses);

        // Filter routes to show only the selected one
        if (selectedRoute) {
          const matchingRoutes = localRoutes.filter(route =>
            route.name === selectedRoute && route.is_active
          );
          setFilteredRoutes(matchingRoutes);
        } else {
          setFilteredRoutes(localRoutes.filter(r => r.is_active));
        }
      } catch (error) {
        console.error('❌ Error filtering buses by position:', error);
        console.error('Error details:', error.response?.data);
        // Fallback to client-side filtering
        applyClientSideFiltering();
      } finally {
        setFilterLoading(false);
      }
    } else {
      // No filters, show all buses with GPS
      applyClientSideFiltering();
    }
  };

  const applyClientSideFiltering = () => {
    // console.log('🔍 Applying client-side filtering. Total buses:', localBuses.length);

    // Filter to only show buses with active GPS transmission
    const newFilteredBuses = localBuses.filter(bus => {
      // Must have GPS location data
      if (!bus.last_location) {
        // console.log(`❌ ${bus.license_plate}: No GPS location`);
        return false;
      }

      // Filter out buses/vans that have been inactive for 1+ hour
      if (shouldHideInactiveBusOrVan(bus)) {
        // console.log(`⏰ ${bus.license_plate}: Inactive for 1+ hour`);
        return false;
      }

      // console.log(`✅ ${bus.license_plate}: Active with GPS`);
      return true;
    });

    // console.log(`✅ Client-side filtering complete: ${newFilteredBuses.length} active buses`);

    setFilteredBuses(newFilteredBuses);
    setFilteredRoutes(localRoutes.filter(r => r.is_active));
  };

  const clearFilters = () => {
    setSelectedRoute('');
    setOriginTown('');
    setDestinationTown('');
    setCurrentPage(1);
  };

  const handleRouteSelection = (routeName) => {
    setSelectedRoute(routeName);
    // Clear origin and destination when route changes
    setOriginTown('');
    setDestinationTown('');
    setCurrentPage(1);
  };

  const getTownName = (townId) => {
    const town = towns.find(t => t.id === townId);
    return town ? town.name : 'Unknown';
  };

  // Calculate statistics based on filtered data
  // Since filteredBuses already contains only buses with active GPS transmission,
  // we can use the length directly
  const totalBuses = filteredBuses.length;
  const activeBuses = filteredBuses.length; // All filtered buses have GPS and are active
  const totalRoutes = filteredRoutes.length;
  const activeRoutes = filteredRoutes.filter(route => route.is_active).length;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Belize Public Transportation</h2>
        <p className="text-sm text-gray-600 mt-1">
          Real-time bus tracking and route information
        </p>
      </div>

      {/* Route Filter Section */}
      <div className="mb-6 bg-blue-50 rounded-lg p-4 border border-blue-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">🚌 Filter by Route</h3>
        <p className="text-sm text-blue-700 mb-4">
          Select a route first, then choose origin and destination towns to filter buses and schedules
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Route *
            </label>
            <select
              value={selectedRoute}
              onChange={(e) => handleRouteSelection(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select a route...</option>
              {routeNames.length > 0 ? (
                routeNames.map(routeName => (
                  <option key={routeName} value={routeName}>
                    {routeName}
                  </option>
                ))
              ) : (
                <option disabled>No routes available</option>
              )}
            </select>
            {routeNames.length === 0 && (
              <p className="text-xs text-gray-500 mt-1">
                Routes must be created by an administrator
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Origin Town
            </label>
            <select
              value={originTown}
              onChange={(e) => setOriginTown(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={!selectedRoute}
            >
              <option value="">Select origin town...</option>
              {selectedRoute ?
                getTownsForRoute(selectedRoute)
                  .sort((a, b) => a.sequence_number - b.sequence_number)
                  .map(town => (
                    <option key={town.id} value={town.id}>
                      #{town.sequence_number} {town.name}
                    </option>
                  ))
                : []
              }
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Destination Town
            </label>
            <select
              value={destinationTown}
              onChange={(e) => setDestinationTown(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={!selectedRoute}
            >
              <option value="">Select destination town...</option>
              {selectedRoute ?
                getTownsForRoute(selectedRoute)
                  .filter(town => town.id !== originTown)
                  .sort((a, b) => a.sequence_number - b.sequence_number)
                  .map(town => (
                    <option key={town.id} value={town.id}>
                      #{town.sequence_number} {town.name}
                    </option>
                  ))
                : []
              }
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={clearFilters}
              className="w-full px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Loading Indicator */}
        {filterLoading && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-300 rounded-md">
            <div className="flex items-center justify-center space-x-3">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
              <p className="text-sm font-medium text-blue-800">
                Filtering buses and routes...
              </p>
            </div>
          </div>
        )}

        {/* Filter Status Display */}
        {!filterLoading && (selectedRoute || originTown || destinationTown) && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-800">Active Filter:</p>
                <p className="text-sm text-green-700">
                  {selectedRoute && (
                    <span className="font-semibold">Route: {selectedRoute}</span>
                  )}
                  {(originTown || destinationTown) && selectedRoute && <span> | </span>}
                  {originTown && destinationTown
                    ? `${getTownName(originTown)} → ${getTownName(destinationTown)}`
                    : originTown
                      ? `From: ${getTownName(originTown)}`
                      : destinationTown
                        ? `To: ${getTownName(destinationTown)}`
                        : ''
                  }
                </p>
              </div>
              {(selectedRoute || originTown || destinationTown) && paginationMeta && (
                <div className="text-sm text-green-700">
                  <p>{paginationMeta.total_count} schedule{paginationMeta.total_count !== 1 ? 's' : ''} found</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Statistics Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="bg-green-50 rounded-lg p-4">
          <div className="flex items-center">
            <div className="text-green-600 text-2xl mr-3">🚌</div>
            <div>
              <p className="text-sm text-green-600 font-medium">Total Buses</p>
              <p className="text-2xl font-bold text-green-800">{totalBuses}</p>
              <p className="text-xs text-green-600">{activeBuses} currently active</p>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 rounded-lg p-4">
          <div className="flex items-center">
            <div className="text-yellow-600 text-2xl mr-3">⚡</div>
            <div>
              <p className="text-sm text-yellow-600 font-medium">Coverage</p>
              <p className="text-2xl font-bold text-yellow-800">
                {totalBuses > 0 ? Math.round((activeBuses / totalBuses) * 100) : 0}%
              </p>
              <p className="text-xs text-yellow-600">live coverage</p>
            </div>
          </div>
        </div>
      </div>

      {/* Time-based filtering info - Collapsible */}
      <div className="mb-6 bg-yellow-50 border-l-4 border-yellow-400 rounded overflow-hidden">
        <div
          className="p-3 flex items-start justify-between cursor-pointer hover:bg-yellow-100 transition-colors"
          onClick={() => setIsScheduleInfoCollapsed(!isScheduleInfoCollapsed)}
        >
          <div className="flex items-start flex-1">
            <span className="text-yellow-600 mr-2">ℹ️</span>
            <div className="text-sm text-yellow-800">
              <p className="font-semibold">Active Schedules & Buses</p>
              {isScheduleInfoCollapsed && (
                <p className="text-xs text-yellow-700 mt-0.5">Click to expand</p>
              )}
            </div>
          </div>
          <button
            className="text-yellow-700 hover:text-yellow-900 ml-2 flex-shrink-0"
            onClick={(e) => {
              e.stopPropagation();
              setIsScheduleInfoCollapsed(!isScheduleInfoCollapsed);
            }}
            aria-label={isScheduleInfoCollapsed ? "Expand" : "Collapse"}
          >
            {isScheduleInfoCollapsed ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            )}
          </button>
        </div>
        {!isScheduleInfoCollapsed && (
          <div className="px-3 pb-3 text-sm text-yellow-800 border-t border-yellow-200 pt-2 mt-1">
            <p className="mb-2">
              <strong>Active Buses:</strong> Showing all buses with active GPS within the filters when applied. Click on a bus to view its location on the map.
            </p>
            <p>
              <strong>Schedules:</strong> Only showing schedules that are within the filters and have at least one bus traveling within the Schedule. Filter uses the current time (now).
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Active Buses Section */}
        <div className="relative">
          {/* Loading Overlay */}
          {filterLoading && (
            <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10 rounded-lg">
              <div className="flex flex-col items-center space-y-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <p className="text-sm text-blue-600 font-medium">Loading buses...</p>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Active Buses ({filteredBuses.length})
              {(originTown || destinationTown) && (
                <span className="text-sm font-normal text-blue-600 ml-2">
                  (filtered)
                </span>
              )}
            </h3>
            <span className="text-xs text-gray-500">
              Click buses to view on map
            </span>
          </div>

          {filteredBuses.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-4xl mb-4">🚌</div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">No buses transmitting GPS data</h4>
              <p className="text-gray-600 text-sm">
                Buses will appear here when they are active and transmitting live GPS location data
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {filteredBuses.map((bus) => (
                <BusCard
                  key={bus.id}
                  bus={bus}
                  onBusClick={onBusClick}
                />
              ))}
            </div>
          )}
        </div>

        {/* Available Routes Section */}
        <div className="relative">
          {/* Loading Overlay */}
          {filterLoading && (
            <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10 rounded-lg">
              <div className="flex flex-col items-center space-y-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <p className="text-sm text-blue-600 font-medium">Loading routes...</p>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Available Routes & Schedules ({
                filteredRoutes.length +
                busSchedules.filter(schedule => {
                  // Calculate actual displayed count after all filters
                  if (!schedule.is_active) return false;
                  if (selectedRoute && schedule.route_name !== selectedRoute) return false;
                  if (originTown) {
                    const hasOrigin = schedule.origin_town_id === originTown ||
                      schedule.stops?.some(stop => stop.town_id === originTown);
                    if (!hasOrigin) return false;
                  }
                  if (destinationTown) {
                    const hasDestination = schedule.destination_town_id === destinationTown ||
                      schedule.stops?.some(stop => stop.town_id === destinationTown);
                    if (!hasDestination) return false;
                  }
                  if (originTown && destinationTown) {
                    return isScheduleStillActive(schedule, originTown, destinationTown);
                  }
                  return true;
                }).length
              })
              {(selectedRoute || originTown || destinationTown) && (
                <span className="text-sm font-normal text-blue-600 ml-2">
                  (filtered)
                </span>
              )}
            </h3>
            <span className="text-xs text-gray-500">
              {paginationMeta && `Page ${paginationMeta.page} of ${paginationMeta.total_pages}`}
            </span>
          </div>

          <div className="space-y-4">
            {/* Bus Owner Schedules */}
            {busSchedules
              .filter(schedule => {
                // Client-side validation to ensure filters match (safeguard)
                if (!schedule.is_active) return false;

                // Verify route filter
                if (selectedRoute && schedule.route_name !== selectedRoute) {
                  console.warn(`Schedule ${schedule.id} has route ${schedule.route_name} but filter is ${selectedRoute}`);
                  return false;
                }

                // Verify origin filter (schedule must include origin town)
                if (originTown) {
                  const hasOrigin = schedule.origin_town_id === originTown ||
                    schedule.stops?.some(stop => stop.town_id === originTown);
                  if (!hasOrigin) {
                    console.warn(`Schedule ${schedule.id} does not include origin ${originTown}`);
                    return false;
                  }
                }

                // Verify destination filter (schedule must include destination town)
                if (destinationTown) {
                  const hasDestination = schedule.destination_town_id === destinationTown ||
                    schedule.stops?.some(stop => stop.town_id === destinationTown);
                  if (!hasDestination) {
                    console.warn(`Schedule ${schedule.id} does not include destination ${destinationTown}`);
                    return false;
                  }
                }

                // Time-based filtering
                if (originTown && destinationTown) {
                  return isScheduleStillActive(schedule, originTown, destinationTown);
                }

                return true;
              })
              .map((schedule) => (
                <BusScheduleCard key={schedule.id} schedule={schedule} towns={towns} />
              ))}

            {/* Traditional Routes */}
            {filteredRoutes.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                buses={filteredBuses}
              />
            ))}

            {/* No Results Message */}
            {filteredRoutes.length === 0 && busSchedules.length === 0 && (
              <div className="text-center py-12">
                <div className="text-4xl mb-4">🛣️</div>
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                  {(originTown && destinationTown) ? 'No upcoming schedules available' :
                    (selectedRoute || originTown || destinationTown) ? 'No routes found for selected filters' :
                      'No routes available'}
                </h4>
                <p className="text-gray-600 text-sm">
                  {(originTown && destinationTown)
                    ? 'All schedules for this route have already departed. Try again tomorrow or select a different route.'
                    : (selectedRoute || originTown || destinationTown)
                      ? 'Try selecting different route/towns or clear filters to see all routes'
                      : 'Bus routes will appear here when they are created by administrators or bus owners'
                  }
                </p>
              </div>
            )}
          </div>

          {/* Pagination Controls */}
          {paginationMeta && paginationMeta.total_pages > 1 && (
            <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={!paginationMeta.has_previous}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${paginationMeta.has_previous
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                >
                  ← Previous
                </button>

                <div className="flex items-center space-x-1">
                  {/* Show page numbers */}
                  {[...Array(paginationMeta.total_pages)].map((_, index) => {
                    const pageNum = index + 1;
                    // Show first page, last page, current page, and pages around current
                    const showPage = pageNum === 1 ||
                      pageNum === paginationMeta.total_pages ||
                      Math.abs(pageNum - paginationMeta.page) <= 1;

                    const showEllipsis = (pageNum === 2 && paginationMeta.page > 3) ||
                      (pageNum === paginationMeta.total_pages - 1 && paginationMeta.page < paginationMeta.total_pages - 2);

                    if (showEllipsis) {
                      return <span key={pageNum} className="px-2 text-gray-400">...</span>;
                    }

                    if (!showPage) return null;

                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${pageNum === paginationMeta.page
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setCurrentPage(prev => Math.min(paginationMeta.total_pages, prev + 1))}
                  disabled={!paginationMeta.has_next}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${paginationMeta.has_next
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                >
                  Next →
                </button>
              </div>

              <div className="text-sm text-gray-600">
                Showing page {paginationMeta.page} of {paginationMeta.total_pages} ({paginationMeta.total_count} total schedules)
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Instructions and Tips */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-medium text-gray-800 mb-2">📱 How to Use Public Bus Tracking:</h4>
        <div className="text-sm text-gray-600 space-y-1">
          <p>• <strong>Click any bus card</strong> to view its real-time location on the map</p>
          <p>• <strong>Live tracking</strong> shows buses with active GPS transmission</p>
          <p>• <strong>Route information</strong> displays schedules and assigned buses</p>
          <p>• <strong>Last update times</strong> help you know how current the data is</p>
        </div>
      </div>
    </div>
  );
};

export default BusesView;