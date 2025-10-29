import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { getTimeSinceUpdate } from '../../utils/config';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * Enhanced Vehicle Management Component
 * Comprehensive CRUD operations for all vehicles
 */
const VehicleManagement = () => {
  const [vehicles, setVehicles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [selectedVehicles, setSelectedVehicles] = useState([]);

  useEffect(() => {
    fetchVehicles();
    fetchUsers();
  }, []);

  const fetchVehicles = async () => {
    try {
      const response = await axios.get(`${API}/admin/vehicles/all`);
      const allVehicles = [...response.data.buses, ...response.data.private_vehicles];
      setVehicles(allVehicles);
    } catch (error) {
      console.error('Failed to fetch vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users/all?limit=5000`);
      // Extract users array from the new API response format
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const handleEdit = (vehicle) => {
    setEditingVehicle(vehicle);
    setShowEditModal(true);
  };

  const handleAdd = () => {
    setShowAddModal(true);
  };

  const handleDelete = async (vehicleId) => {
    if (window.confirm('Are you sure you want to delete this vehicle?')) {
      try {
        await axios.delete(`${API}/admin/vehicles/${vehicleId}`);
        alert('Vehicle deleted successfully!');
        fetchVehicles();
      } catch (error) {
        console.error('Failed to delete vehicle:', error);
        alert('Failed to delete vehicle. Please try again.');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedVehicles.length === 0) {
      alert('Please select vehicles to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedVehicles.length} vehicles?`)) {
      try {
        await axios.delete(`${API}/admin/bulk-delete`, {
          data: { type: 'vehicles', ids: selectedVehicles }
        });
        alert(`${selectedVehicles.length} vehicles deleted successfully!`);
        setSelectedVehicles([]);
        fetchVehicles();
      } catch (error) {
        console.error('Failed to delete vehicles:', error);
        alert('Failed to delete vehicles. Please try again.');
      }
    }
  };

  const handleSelectVehicle = (vehicleId) => {
    setSelectedVehicles(prev =>
      prev.includes(vehicleId)
        ? prev.filter(id => id !== vehicleId)
        : [...prev, vehicleId]
    );
  };

  const handleSelectAll = () => {
    if (selectedVehicles.length === filteredVehicles.length) {
      setSelectedVehicles([]);
    } else {
      setSelectedVehicles(filteredVehicles.map(v => v.id));
    }
  };

  // Get unique owners who have vehicles
  const vehicleOwners = users.filter(user => 
    vehicles.some(vehicle => vehicle.owner_id === user.id)
  );

  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesSearch = (
      vehicle.make?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.license_plate?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.gps_device_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.owner_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.owner_email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const matchesType = filterType === 'all' ||
      (filterType === 'bus' && vehicle.vehicle_type === 'bus') ||
      (filterType === 'private' && vehicle.vehicle_type !== 'bus') ||
      (filterType === 'public' && vehicle.is_public) ||
      (filterType === 'private_owned' && !vehicle.is_public);

    const matchesOwner = ownerFilter === 'all' || 
      (ownerFilter === vehicle.owner_id);

    return matchesSearch && matchesType && matchesOwner;
  });

  const VehicleCard = ({ vehicle }) => (
    <div className="border rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={selectedVehicles.includes(vehicle.id)}
            onChange={() => handleSelectVehicle(vehicle.id)}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <div>
            <h3 className="font-semibold text-lg text-gray-900">
              {vehicle.year} {vehicle.make} {vehicle.model}
            </h3>
            <p className="text-sm text-gray-600">License: {vehicle.license_plate}</p>
          </div>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => handleEdit(vehicle)}
            className="text-blue-600 hover:text-blue-800 text-sm px-3 py-1 border border-blue-600 rounded hover:bg-blue-50"
          >
            ✏️ Edit
          </button>
          <button
            onClick={() => handleDelete(vehicle.id)}
            className="text-red-600 hover:text-red-800 text-sm px-3 py-1 border border-red-600 rounded hover:bg-red-50"
          >
            🗑️ Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <p className="font-medium text-gray-800">Owner:</p>
          <p className="text-gray-600">{vehicle.owner_name || 'Unknown'}</p>
          <p className="text-xs text-gray-500">{vehicle.owner_email || 'Unknown'}</p>
        </div>
        <div>
          <p className="font-medium text-gray-800">GPS Device:</p>
          <p className="text-gray-600">{vehicle.gps_device_id || 'Not assigned'}</p>
        </div>
        <div>
          <p className="font-medium text-gray-800">Type:</p>
          <p className="text-gray-600 capitalize">{vehicle.vehicle_type}</p>
        </div>
        <div>
          <p className="font-medium text-gray-800">Status:</p>
          <div className="flex flex-col space-y-1">
            <span className={`px-2 py-1 rounded-full text-xs ${vehicle.is_public ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
              }`}>
              {vehicle.is_public ? 'Public' : 'Private'}
            </span>
            <span className={`px-2 py-1 rounded-full text-xs ${vehicle.is_active === false ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
              }`}>
              {vehicle.is_active === false ? 'Inactive' : 'Active'}
            </span>
          </div>
        </div>
      </div>

      {vehicle.last_location && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded">
          <p className="text-sm font-medium text-green-800">Last Location:</p>
          <p className="text-xs text-green-700">
            {vehicle.last_location.latitude?.toFixed(6)}, {vehicle.last_location.longitude?.toFixed(6)}
          </p>
          <p className="text-xs text-green-600">
            {getTimeSinceUpdate(vehicle.last_updated)}
          </p>
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-4xl mb-4">🚗</div>
          <p className="text-gray-600">Loading vehicles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Vehicle Management</h2>
          <p className="text-gray-600 mt-1">Comprehensive vehicle editing and management</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={handleAdd}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 flex items-center"
          >
            ➕ Add Vehicle
          </button>
          {selectedVehicles.length > 0 && (
            <button
              onClick={handleBulkDelete}
              className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
            >
              🗑️ Delete Selected ({selectedVehicles.length})
            </button>
          )}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
          <div className="flex items-center">
            <div className="text-blue-600 text-3xl mr-4">🚗</div>
            <div>
              <p className="text-sm text-blue-600 font-medium">Total Vehicles</p>
              <p className="text-2xl font-bold text-blue-800">{vehicles.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-green-50 rounded-lg p-6 border border-green-200">
          <div className="flex items-center">
            <div className="text-green-600 text-3xl mr-4">🚌</div>
            <div>
              <p className="text-sm text-green-600 font-medium">Public Buses</p>
              <p className="text-2xl font-bold text-green-800">
                {vehicles.filter(v => v.vehicle_type === 'bus').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-purple-50 rounded-lg p-6 border border-purple-200">
          <div className="flex items-center">
            <div className="text-purple-600 text-3xl mr-4">🏠</div>
            <div>
              <p className="text-sm text-purple-600 font-medium">Private Vehicles</p>
              <p className="text-2xl font-bold text-purple-800">
                {vehicles.filter(v => v.vehicle_type !== 'bus').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 rounded-lg p-6 border border-yellow-200">
          <div className="flex items-center">
            <div className="text-yellow-600 text-3xl mr-4">📡</div>
            <div>
              <p className="text-sm text-yellow-600 font-medium">With GPS</p>
              <p className="text-2xl font-bold text-yellow-800">
                {vehicles.filter(v => v.gps_device_id).length}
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
              placeholder="Search vehicles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex space-x-4">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Vehicles</option>
              <option value="bus">Buses Only</option>
              <option value="private">Private Only</option>
              <option value="public">Public Vehicles</option>
              <option value="private_owned">Private Owned</option>
            </select>

            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Owners</option>
              {vehicleOwners.map(user => (
                <option key={user.id} value={user.id}>
                  {user.username} ({user.email})
                </option>
              ))}
            </select>

            <button
              onClick={handleSelectAll}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              {selectedVehicles.length === filteredVehicles.length ? 'Deselect All' : 'Select All'}
            </button>

            <button
              onClick={fetchVehicles}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Vehicles List */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">
          Vehicles ({filteredVehicles.length})
        </h3>

        {filteredVehicles.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-gray-500">
              {searchTerm || filterType !== 'all'
                ? 'No vehicles match your search criteria'
                : 'No vehicles found'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVehicles.map(vehicle => (
              <VehicleCard key={vehicle.id} vehicle={vehicle} />
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <VehicleEditModal
          vehicle={editingVehicle}
          users={users}
          onClose={() => {
            setShowEditModal(false);
            setEditingVehicle(null);
          }}
          onUpdate={fetchVehicles}
        />
      )}

      {showAddModal && (
        <VehicleAddModal
          users={users}
          onClose={() => setShowAddModal(false)}
          onAdd={fetchVehicles}
        />
      )}
    </div>
  );
};

/**
 * Vehicle Edit Modal Component
 */
const VehicleEditModal = ({ vehicle, users, onClose, onUpdate }) => {
  const [formData, setFormData] = useState({
    make: vehicle.make || '',
    model: vehicle.model || '',
    year: vehicle.year || '',
    color: vehicle.color || '',
    license_plate: vehicle.license_plate || '',
    gps_device_id: vehicle.gps_device_id || '',
    vehicle_type: vehicle.vehicle_type || 'private',
    is_public: vehicle.is_public || false,
    is_active: vehicle.is_active !== false,
    owner_id: vehicle.owner_id || '',
    update_frequency: vehicle.update_frequency || 30,
    phone_number: vehicle.phone_number || '',
    date_started: vehicle.date_started ? new Date(vehicle.date_started).toISOString().split('T')[0] : '',
    monthly_cost: vehicle.monthly_cost || ''
  });

  const [ownerSearchTerm, setOwnerSearchTerm] = useState('');
  const [showOwnerDropdown, setShowOwnerDropdown] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showOwnerDropdown && !event.target.closest('.owner-select-container')) {
        setShowOwnerDropdown(false);
        setOwnerSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showOwnerDropdown]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Prepare data for submission - convert date_started to proper format
      const submitData = { ...formData };
      if (submitData.date_started) {
        // Convert YYYY-MM-DD to ISO datetime string
        submitData.date_started = new Date(submitData.date_started + 'T00:00:00Z').toISOString();
      } else {
        // Send null if empty
        submitData.date_started = null;
      }

      // Convert monthly_cost to proper numeric value
      if (submitData.monthly_cost) {
        submitData.monthly_cost = parseFloat(submitData.monthly_cost);
      } else {
        submitData.monthly_cost = null;
      }

      await axios.put(`${API}/admin/vehicles/${vehicle.id}`, submitData);
      alert('Vehicle updated successfully!');
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to update vehicle:', error);
      alert('Failed to update vehicle. Please try again.');
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Filter users based on search term
  const filteredUsers = users.filter(user =>
    user.username?.toLowerCase().includes(ownerSearchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(ownerSearchTerm.toLowerCase()) ||
    user.id?.toString().includes(ownerSearchTerm)
  );

  // Get selected user for display
  const selectedUser = users.find(u => u.id === formData.owner_id);
  const displayValue = selectedUser
    ? `${selectedUser.username} (${selectedUser.email})`
    : '';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-2xl font-bold text-gray-900 mb-6">Edit Vehicle</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Make</label>
              <input
                type="text"
                value={formData.make}
                onChange={(e) => handleChange('make', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) => handleChange('model', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
              <input
                type="number"
                value={formData.year}
                onChange={(e) => handleChange('year', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="1900"
                max="2030"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
              <input
                type="text"
                value={formData.color}
                onChange={(e) => handleChange('color', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">License Plate</label>
            <input
              type="text"
              value={formData.license_plate}
              onChange={(e) => handleChange('license_plate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">GPS Device ID</label>
            <input
              type="text"
              value={formData.gps_device_id}
              onChange={(e) => handleChange('gps_device_id', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., GPS-BZ-001"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input
              type="tel"
              value={formData.phone_number}
              onChange={(e) => handleChange('phone_number', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., +1-234-567-8900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date Started</label>
            <input
              type="date"
              value={formData.date_started}
              onChange={(e) => handleChange('date_started', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Cost</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.monthly_cost}
              onChange={(e) => handleChange('monthly_cost', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., 250.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Owner</label>
            <div className="relative owner-select-container">
              <input
                type="text"
                value={showOwnerDropdown ? ownerSearchTerm : displayValue}
                onChange={(e) => setOwnerSearchTerm(e.target.value)}
                onFocus={() => setShowOwnerDropdown(true)}
                placeholder="Search owner by name or email..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={!formData.owner_id}
              />
              {showOwnerDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map(user => (
                      <div
                        key={user.id}
                        onClick={() => {
                          handleChange('owner_id', user.id);
                          setOwnerSearchTerm('');
                          setShowOwnerDropdown(false);
                        }}
                        className={`px-3 py-2 cursor-pointer hover:bg-blue-50 ${
                          formData.owner_id === user.id ? 'bg-blue-100' : ''
                        }`}
                      >
                        <div className="font-medium">{user.username}</div>
                        <div className="text-sm text-gray-600">{user.email}</div>
                      </div>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-gray-500">No users found</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type</label>
              <select
                value={formData.vehicle_type}
                onChange={(e) => handleChange('vehicle_type', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="private">Private</option>
                <option value="bus">Bus</option>
                <option value="taxi">Taxi</option>
                <option value="truck">Truck</option>
                <option value="van">Van</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Update Frequency (seconds)</label>
              <input
                type="number"
                value={formData.update_frequency}
                onChange={(e) => handleChange('update_frequency', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="5"
                max="300"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_public"
                checked={formData.is_public}
                onChange={(e) => handleChange('is_public', e.target.checked)}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="is_public" className="ml-2 text-sm text-gray-700">
                Public vehicle (visible to all users)
              </label>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => handleChange('is_active', e.target.checked)}
                className="h-4 w-4 text-green-600 rounded border-gray-300"
              />
              <label htmlFor="is_active" className="ml-2 text-sm text-gray-700">
                Active vehicle (shows on map)
              </label>
            </div>
          </div>

          <div className="flex justify-end space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Update Vehicle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * Vehicle Add Modal Component
 */
const VehicleAddModal = ({ users, onClose, onAdd }) => {
  const [formData, setFormData] = useState({
    make: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    license_plate: '',
    gps_device_id: '',
    vehicle_type: 'private',
    is_public: false,
    is_active: true,
    owner_id: '',
    update_frequency: 30,
    phone_number: '',
    date_started: '',
    monthly_cost: ''
  });

  const [ownerSearchTerm, setOwnerSearchTerm] = useState('');
  const [showOwnerDropdown, setShowOwnerDropdown] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showOwnerDropdown && !event.target.closest('.owner-select-container')) {
        setShowOwnerDropdown(false);
        setOwnerSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showOwnerDropdown]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Prepare data for submission
      const submitData = { ...formData };

      // Convert date_started to proper format
      if (submitData.date_started) {
        submitData.date_started = new Date(submitData.date_started + 'T00:00:00Z').toISOString();
      } else {
        submitData.date_started = null;
      }

      // Convert monthly_cost to proper numeric value
      if (submitData.monthly_cost) {
        submitData.monthly_cost = parseFloat(submitData.monthly_cost);
      } else {
        submitData.monthly_cost = null;
      }

      await axios.post(`${API}/admin/vehicles`, submitData);
      alert('Vehicle added successfully!');
      onAdd();
      onClose();
    } catch (error) {
      console.error('Failed to add vehicle:', error);
      alert(`Failed to add vehicle: ${error.response?.data?.detail || error.message}`);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Filter users based on search term
  const filteredUsers = users.filter(user =>
    user.username?.toLowerCase().includes(ownerSearchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(ownerSearchTerm.toLowerCase()) ||
    user.id?.toString().includes(ownerSearchTerm)
  );

  // Get selected user for display
  const selectedUser = users.find(u => u.id === formData.owner_id);
  const displayValue = selectedUser
    ? `${selectedUser.username} (${selectedUser.email})`
    : '';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-2xl font-bold text-gray-900 mb-6">Add New Vehicle</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Make</label>
              <input
                type="text"
                value={formData.make}
                onChange={(e) => handleChange('make', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) => handleChange('model', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Year</label>
              <input
                type="number"
                value={formData.year}
                onChange={(e) => handleChange('year', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="1900"
                max="2030"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
              <input
                type="text"
                value={formData.color}
                onChange={(e) => handleChange('color', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">License Plate</label>
            <input
              type="text"
              value={formData.license_plate}
              onChange={(e) => handleChange('license_plate', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">GPS Device ID</label>
            <input
              type="text"
              value={formData.gps_device_id}
              onChange={(e) => handleChange('gps_device_id', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., GPS-BZ-001"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
            <input
              type="tel"
              value={formData.phone_number}
              onChange={(e) => handleChange('phone_number', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., +1-234-567-8900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date Started</label>
            <input
              type="date"
              value={formData.date_started}
              onChange={(e) => handleChange('date_started', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Cost</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={formData.monthly_cost}
              onChange={(e) => handleChange('monthly_cost', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., 250.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Owner</label>
            <div className="relative owner-select-container">
              <input
                type="text"
                value={showOwnerDropdown ? ownerSearchTerm : displayValue}
                onChange={(e) => setOwnerSearchTerm(e.target.value)}
                onFocus={() => setShowOwnerDropdown(true)}
                placeholder="Search owner by name or email..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required={!formData.owner_id}
              />
              {showOwnerDropdown && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map(user => (
                      <div
                        key={user.id}
                        onClick={() => {
                          handleChange('owner_id', user.id);
                          setOwnerSearchTerm('');
                          setShowOwnerDropdown(false);
                        }}
                        className={`px-3 py-2 cursor-pointer hover:bg-blue-50 ${
                          formData.owner_id === user.id ? 'bg-blue-100' : ''
                        }`}
                      >
                        <div className="font-medium">{user.username}</div>
                        <div className="text-sm text-gray-600">{user.email}</div>
                      </div>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-gray-500">No users found</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type</label>
              <select
                value={formData.vehicle_type}
                onChange={(e) => handleChange('vehicle_type', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="private">Private</option>
                <option value="bus">Bus</option>
                <option value="taxi">Taxi</option>
                <option value="truck">Truck</option>
                <option value="van">Van</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Update Frequency (seconds)</label>
              <input
                type="number"
                value={formData.update_frequency}
                onChange={(e) => handleChange('update_frequency', parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="5"
                max="300"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_public_add"
                checked={formData.is_public}
                onChange={(e) => handleChange('is_public', e.target.checked)}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="is_public_add" className="ml-2 text-sm text-gray-700">
                Public vehicle (visible to all users)
              </label>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_active_add"
                checked={formData.is_active}
                onChange={(e) => handleChange('is_active', e.target.checked)}
                className="h-4 w-4 text-green-600 rounded border-gray-300"
              />
              <label htmlFor="is_active_add" className="ml-2 text-sm text-gray-700">
                Active vehicle (shows on map)
              </label>
            </div>
          </div>

          <div className="flex justify-end space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
            >
              Add Vehicle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VehicleManagement;