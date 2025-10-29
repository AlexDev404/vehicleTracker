import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * Location Update Management Component
 * View and delete location updates for tracking purposes
 */
const LocationUpdateManagement = () => {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterVehicle, setFilterVehicle] = useState('');
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [limit, setLimit] = useState(100);

  useEffect(() => {
    fetchLocations();
  }, [limit]);

  const fetchLocations = async () => {
    try {
      const params = { limit };
      if (filterVehicle) params.vehicle_id = filterVehicle;
      
      const response = await axios.get(`${API}/admin/location-updates/all`, { params });
      setLocations(response.data);
    } catch (error) {
      console.error('Failed to fetch location updates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (locationId) => {
    if (window.confirm('Are you sure you want to delete this location update?')) {
      try {
        await axios.delete(`${API}/admin/location-updates/${locationId}`);
        alert('Location update deleted successfully!');
        fetchLocations();
      } catch (error) {
        console.error('Failed to delete location update:', error);
        alert('Failed to delete location update. Please try again.');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedLocations.length === 0) {
      alert('Please select location updates to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedLocations.length} location updates?`)) {
      try {
        await axios.delete(`${API}/admin/bulk-delete`, {
          data: { type: 'location_updates', ids: selectedLocations }
        });
        alert(`${selectedLocations.length} location updates deleted successfully!`);
        setSelectedLocations([]);
        fetchLocations();
      } catch (error) {
        console.error('Failed to delete location updates:', error);
        alert('Failed to delete location updates. Please try again.');
      }
    }
  };

  const handleSelectLocation = (locationId) => {
    setSelectedLocations(prev => 
      prev.includes(locationId) 
        ? prev.filter(id => id !== locationId)
        : [...prev, locationId]
    );
  };

  const handleSelectAll = () => {
    if (selectedLocations.length === filteredLocations.length) {
      setSelectedLocations([]);
    } else {
      setSelectedLocations(filteredLocations.map(location => location.id));
    }
  };

  const filteredLocations = locations.filter(location => {
    const matchesSearch = (
      location.vehicle_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      location.id?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    return matchesSearch;
  });

  const LocationCard = ({ location }) => (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={selectedLocations.includes(location.id)}
            onChange={() => handleSelectLocation(location.id)}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <div className="flex-1">
            <h3 className="font-semibold text-sm text-gray-900">Vehicle: {location.vehicle_id}</h3>
            <p className="text-xs text-gray-600">ID: {location.id}</p>
          </div>
        </div>
        <button
          onClick={() => handleDelete(location.id)}
          className="text-red-600 hover:text-red-800 text-sm px-2 py-1 border border-red-600 rounded hover:bg-red-50"
        >
          🗑️
        </button>
      </div>
      
      <div className="space-y-2 text-xs">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="font-medium text-gray-800">Latitude:</p>
            <p className="text-gray-600">{location.latitude?.toFixed(6)}</p>
          </div>
          <div>
            <p className="font-medium text-gray-800">Longitude:</p>
            <p className="text-gray-600">{location.longitude?.toFixed(6)}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="font-medium text-gray-800">Speed:</p>
            <p className="text-gray-600">{location.speed || 0} km/h</p>
          </div>
          <div>
            <p className="font-medium text-gray-800">Heading:</p>
            <p className="text-gray-600">{location.heading || 0}°</p>
          </div>
        </div>
        
        <div>
          <p className="font-medium text-gray-800">Timestamp:</p>
          <p className="text-gray-600">{new Date(location.timestamp).toLocaleString()}</p>
        </div>
        
        {location.accuracy && (
          <div>
            <p className="font-medium text-gray-800">Accuracy:</p>
            <p className="text-gray-600">{location.accuracy}m</p>
          </div>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-4xl mb-4">📍</div>
          <p className="text-gray-600">Loading location updates...</p>
        </div>
      </div>
    );
  }

  const uniqueVehicles = [...new Set(locations.map(loc => loc.vehicle_id))];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Location Update Management</h2>
          <p className="text-gray-600 mt-1">View and manage GPS location updates</p>
        </div>
        {selectedLocations.length > 0 && (
          <button
            onClick={handleBulkDelete}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
          >
            🗑️ Delete Selected ({selectedLocations.length})
          </button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
          <div className="flex items-center">
            <div className="text-blue-600 text-3xl mr-4">📍</div>
            <div>
              <p className="text-sm text-blue-600 font-medium">Total Updates</p>
              <p className="text-2xl font-bold text-blue-800">{locations.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-green-50 rounded-lg p-6 border border-green-200">
          <div className="flex items-center">
            <div className="text-green-600 text-3xl mr-4">🚗</div>
            <div>
              <p className="text-sm text-green-600 font-medium">Tracked Vehicles</p>
              <p className="text-2xl font-bold text-green-800">{uniqueVehicles.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-purple-50 rounded-lg p-6 border border-purple-200">
          <div className="flex items-center">
            <div className="text-purple-600 text-3xl mr-4">🕐</div>
            <div>
              <p className="text-sm text-purple-600 font-medium">Latest Update</p>
              <p className="text-sm font-bold text-purple-800">
                {locations.length > 0 ? new Date(locations[0].timestamp).toLocaleString() : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
          <div className="flex-1 max-w-md">
            <input
              type="text"
              placeholder="Search location updates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div className="flex space-x-4">
            <select
              value={filterVehicle}
              onChange={(e) => setFilterVehicle(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Vehicles</option>
              {uniqueVehicles.map(vehicleId => (
                <option key={vehicleId} value={vehicleId}>{vehicleId}</option>
              ))}
            </select>
            
            <select
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value))}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={50}>50 records</option>
              <option value={100}>100 records</option>
              <option value={200}>200 records</option>
              <option value={500}>500 records</option>
            </select>
            
            <button
              onClick={handleSelectAll}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              {selectedLocations.length === filteredLocations.length ? 'Deselect All' : 'Select All'}
            </button>
            
            <button
              onClick={fetchLocations}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Location Updates List */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">
          Location Updates ({filteredLocations.length})
        </h3>
        
        {filteredLocations.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-gray-500">
              {searchTerm || filterVehicle 
                ? 'No location updates match your search criteria' 
                : 'No location updates found'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredLocations.map(location => (
              <LocationCard key={location.id} location={location} />
            ))}
          </div>
        )}
      </div>

      {/* Data Management Info */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">📊 Data Management</h3>
        <div className="text-sm text-gray-600 space-y-2">
          <p>• <strong>Location Updates:</strong> GPS coordinates, speed, and heading data from vehicles</p>
          <p>• <strong>Storage:</strong> Limited to most recent updates to prevent database bloat</p>
          <p>• <strong>Deletion:</strong> Remove outdated or unnecessary location data</p>
          <p>• <strong>Bulk Operations:</strong> Efficient management of multiple records</p>
        </div>
        
        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-sm text-yellow-800">
            <strong>⚠️ Data Policy:</strong> Location data is automatically cleaned up after 30 days. 
            Manual deletion is available for immediate cleanup needs.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LocationUpdateManagement;