/*
 * Van ETA Display Component
 *
 * Displays real-time estimated arrival times for van routes.
 * Shows which vans are coming to each stop and when they'll arrive.
 * Auto-refreshes every 30 seconds.
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../../utils/config';

const VanETADisplay = () => {
  const [etaData, setEtaData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdate, setLastUpdate] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);

  // Fetch ETA data
  const fetchETA = async () => {
    try {
      const response = await axios.get(`${API}/van-routes/eta/all`);
      setEtaData(response.data);
      setLastUpdate(new Date());
      setError('');

      // Select first route by default if none selected
      if (!selectedRoute && response.data.length > 0) {
        setSelectedRoute(response.data[0].route_id);
      }
    } catch (error) {
      console.error('Error fetching ETA data:', error);
      if (error.response?.status === 403) {
        setError('No routes with ETA enabled');
      } else {
        setError('Failed to load ETA data');
      }
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchETA();

    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchETA, 30000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (minutes) => {
    if (minutes < 1) {
      return 'Arriving now';
    } else if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    } else {
      const hours = Math.floor(minutes / 60);
      const mins = Math.round(minutes % 60);
      return `${hours}h ${mins}m`;
    }
  };

  const formatLastUpdate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const getSelectedRouteData = () => {
    return etaData.find(route => route.route_id === selectedRoute);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="text-4xl mb-2">⏳</div>
          <p className="text-gray-600">Loading van arrival times...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded">
        <p className="font-medium">No ETA Information Available</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  if (etaData.length === 0) {
    return (
      <div className="text-center py-8 bg-gray-50 rounded-lg">
        <div className="text-4xl mb-2">🚐</div>
        <p className="text-gray-600 font-medium">No van routes with ETA enabled</p>
        <p className="text-sm text-gray-500 mt-1">Check back later for van arrival times</p>
      </div>
    );
  }

  const routeData = getSelectedRouteData();

  return (
    <div className="space-y-4">
      {/* Header with last update */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-900">🚐 Van Arrival Times</h2>
        {lastUpdate && (
          <div className="text-xs text-gray-500">
            Last updated: {formatLastUpdate(lastUpdate)}
          </div>
        )}
      </div>

      {/* Route selector tabs */}
      {etaData.length > 1 && (
        <div className="flex space-x-2 overflow-x-auto pb-2">
          {etaData.map((route) => (
            <button
              key={route.route_id}
              onClick={() => setSelectedRoute(route.route_id)}
              className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                selectedRoute === route.route_id
                  ? 'text-white shadow-md'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              style={{
                backgroundColor: selectedRoute === route.route_id ? route.route_color : undefined
              }}
            >
              {route.route_name}
            </button>
          ))}
        </div>
      )}

      {routeData ? (
        <div className="space-y-3">
          {/* Active vehicles info */}
          {routeData.vehicles.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm font-medium text-blue-900 mb-2">
                Active Vans ({routeData.vehicles.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {routeData.vehicles.map((vehicle) => (
                  <div key={vehicle.vehicle_id} className="text-xs bg-white rounded p-2">
                    <p className="font-medium text-gray-900">{vehicle.license_plate}</p>
                    {vehicle.driver_name && (
                      <p className="text-gray-600">{vehicle.driver_name}</p>
                    )}
                    <p className="text-gray-500 text-xs">
                      Updated: {formatLastUpdate(vehicle.last_update)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stops with ETA */}
          {routeData.stops_eta.length === 0 ? (
            <div className="text-center py-6 bg-gray-50 rounded-lg">
              <p className="text-gray-600">No stops configured for this route</p>
            </div>
          ) : (
            <div className="space-y-3">
              {routeData.stops_eta.map((stop) => (
                <div
                  key={stop.stop_id}
                  className="bg-white border-2 rounded-lg shadow-sm hover:shadow-md transition-shadow"
                  style={{ borderColor: routeData.route_color }}
                >
                  {/* Stop header */}
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-lg"
                          style={{ backgroundColor: routeData.route_color }}
                        >
                          {stop.sequence}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900 text-lg">
                            {stop.stop_name}
                          </h3>
                          {stop.schedule && stop.schedule.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {stop.schedule.map((sched, idx) => (
                                <span
                                  key={idx}
                                  className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded"
                                >
                                  {sched.time}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Van arrivals */}
                  <div className="p-4">
                    {stop.vehicles_eta.length === 0 ? (
                      <div className="text-center py-3 text-gray-500 text-sm">
                        No vans currently tracking to this stop
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {stop.vehicles_eta.map((vehicleETA, idx) => (
                          <div
                            key={vehicleETA.vehicle_id}
                            className={`flex items-center justify-between p-3 rounded-lg ${
                              idx === 0
                                ? 'bg-green-50 border-2 border-green-300'
                                : 'bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              {idx === 0 && (
                                <span className="text-2xl">🚐</span>
                              )}
                              <div>
                                <p className="font-medium text-gray-900">
                                  {vehicleETA.license_plate}
                                  {idx === 0 && (
                                    <span className="ml-2 text-xs font-bold text-green-700">
                                      NEXT VAN
                                    </span>
                                  )}
                                </p>
                                {vehicleETA.driver_name && (
                                  <p className="text-sm text-gray-600">
                                    {vehicleETA.driver_name}
                                  </p>
                                )}
                                <p className="text-xs text-gray-500">
                                  {vehicleETA.distance_km} km away
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p
                                className={`text-2xl font-bold ${
                                  idx === 0 ? 'text-green-700' : 'text-gray-700'
                                }`}
                              >
                                {formatTime(vehicleETA.eta_minutes)}
                              </p>
                              {vehicleETA.eta_minutes >= 1 && (
                                <p className="text-xs text-gray-500">
                                  ETA
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-6 bg-gray-50 rounded-lg">
          <p className="text-gray-600">Select a route to view arrival times</p>
        </div>
      )}

      {/* Refresh button */}
      <div className="flex justify-center pt-2">
        <button
          onClick={fetchETA}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
        >
          🔄 Refresh Now
        </button>
      </div>
    </div>
  );
};

export default VanETADisplay;
