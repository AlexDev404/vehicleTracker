import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * Format timestamp with proper UTC handling
 * @param {string} timestamp - UTC timestamp string 
 * @returns {string} Formatted local time string
 */
const formatTimestamp = (timestamp) => {
  if (!timestamp) return 'Unknown time';

  let dateTime;
  if (typeof timestamp === 'string') {
    // Handle ISO timestamp strings properly
    if (timestamp.endsWith('Z')) {
      dateTime = new Date(timestamp);
    } else if (timestamp.includes('T')) {
      // ISO string without timezone - assume UTC
      dateTime = new Date(timestamp + 'Z');
    } else {
      // Fallback for other formats
      dateTime = new Date(timestamp);
    }
  } else {
    // Handle Date objects
    dateTime = new Date(timestamp);
  }

  // Check if date is valid
  if (isNaN(dateTime.getTime())) {
    console.warn('Invalid timestamp:', timestamp);
    return 'Invalid time';
  }

  return dateTime.toLocaleString();
};

/**
 * Route Subscription Management Component
 * Comprehensive CRUD operations for route subscriptions
 */
const RouteSubscriptionManagement = () => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState(null);
  const [selectedSubscriptions, setSelectedSubscriptions] = useState([]);

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  const fetchSubscriptions = async () => {
    try {
      const response = await axios.get(`${API}/admin/route-subscriptions/all`);
      setSubscriptions(response.data || []);
    } catch (error) {
      console.error('Failed to fetch subscriptions:', error);
      setSubscriptions([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (subscription) => {
    setEditingSubscription(subscription);
    setShowEditModal(true);
  };

  const handleDelete = async (subscriptionId) => {
    if (window.confirm('Are you sure you want to delete this subscription?')) {
      try {
        await axios.delete(`${API}/admin/route-subscriptions/${subscriptionId}`);
        alert('Subscription deleted successfully!');
        fetchSubscriptions();
      } catch (error) {
        console.error('Failed to delete subscription:', error);
        alert('Failed to delete subscription. Please try again.');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedSubscriptions.length === 0) {
      alert('Please select subscriptions to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedSubscriptions.length} subscriptions?`)) {
      try {
        await axios.delete(`${API}/admin/bulk-delete`, {
          data: { type: 'route_subscriptions', ids: selectedSubscriptions }
        });
        alert(`${selectedSubscriptions.length} subscriptions deleted successfully!`);
        setSelectedSubscriptions([]);
        fetchSubscriptions();
      } catch (error) {
        console.error('Failed to delete subscriptions:', error);
        alert('Failed to delete subscriptions. Please try again.');
      }
    }
  };

  const handleSelectSubscription = (subscriptionId) => {
    setSelectedSubscriptions(prev =>
      prev.includes(subscriptionId)
        ? prev.filter(id => id !== subscriptionId)
        : [...prev, subscriptionId]
    );
  };

  const handleSelectAll = () => {
    if (selectedSubscriptions.length === filteredSubscriptions.length) {
      setSelectedSubscriptions([]);
    } else {
      setSelectedSubscriptions(filteredSubscriptions.map(sub => sub.id));
    }
  };

  const filteredSubscriptions = subscriptions.filter(subscription => {
    const matchesSearch = (
      (subscription.pickup_location && typeof subscription.pickup_location === 'string' &&
        subscription.pickup_location.toString().toLowerCase().includes(searchTerm.toLowerCase())) ||
      (subscription.route_name && subscription.route_name.toString().toLowerCase().includes(searchTerm.toLowerCase())) ||
      (subscription.user_id && subscription.user_id.toString().toLowerCase().includes(searchTerm.toLowerCase())) ||
      (subscription.origin_town && subscription.origin_town.toString().toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const matchesStatus = filterStatus === 'all' ||
      (filterStatus === 'active' && subscription.is_active) ||
      (filterStatus === 'inactive' && !subscription.is_active);

    return matchesSearch && matchesStatus;
  });

  const SubscriptionCard = ({ subscription }) => (
    <div className="border rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={selectedSubscriptions.includes(subscription.id)}
            onChange={() => handleSelectSubscription(subscription.id)}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <div className="flex-1">
            <h3 className="font-semibold text-lg text-gray-900">{subscription.route_name || 'N/A'}</h3>
            <p className="text-sm text-gray-600">User: {subscription.user_id || 'N/A'}</p>
          </div>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => handleEdit(subscription)}
            className="text-blue-600 hover:text-blue-800 text-sm px-3 py-1 border border-blue-600 rounded hover:bg-blue-50"
          >
            ✏️ Edit
          </button>
          <button
            onClick={() => handleDelete(subscription.id)}
            className="text-red-600 hover:text-red-800 text-sm px-3 py-1 border border-red-600 rounded hover:bg-red-50"
          >
            🗑️ Delete
          </button>
        </div>
      </div>

      <div className="space-y-3 text-sm">
        <div>
          <p className="font-medium text-gray-800">Pickup Location:</p>
          <p className="text-gray-600">
            {subscription.pickup_location && typeof subscription.pickup_location === 'object'
              ? `${subscription.pickup_location.lat?.toFixed(4) || 'N/A'}, ${subscription.pickup_location.lng?.toFixed(4) || 'N/A'}`
              : subscription.pickup_location || 'Not specified'
            }
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-medium text-gray-800">Departure Time:</p>
            <p className="text-gray-600">{subscription.departure_time || 'Not specified'}</p>
          </div>
          <div>
            <p className="font-medium text-gray-800">Status:</p>
            <span className={`px-2 py-1 rounded-full text-xs ${subscription.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
              {subscription.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-medium text-gray-800">Notification Distance:</p>
            <p className="text-gray-600">{subscription.notification_distance || subscription.notification_distance_miles || 1} km</p>
          </div>
          <div>
            <p className="font-medium text-gray-800">Coordinates:</p>
            <p className="text-gray-600 text-xs">
              {/* Handle both direct lat/lng fields and nested pickup_location object */}
              {subscription.pickup_latitude?.toFixed(4) || subscription.pickup_location?.lat?.toFixed(4) || 'N/A'}, {subscription.pickup_longitude?.toFixed(4) || subscription.pickup_location?.lng?.toFixed(4) || 'N/A'}
            </p>
          </div>
        </div>

        {subscription.created_at && (
          <div className="text-xs text-gray-500">
            <p>Created: {formatTimestamp(user.created_at)}</p>
          </div>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-4xl mb-4">🚌</div>
          <p className="text-gray-600">Loading subscriptions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Route Subscription Management</h2>
          <p className="text-gray-600 mt-1">Manage user route subscriptions and notifications</p>
        </div>
        {selectedSubscriptions.length > 0 && (
          <button
            onClick={handleBulkDelete}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
          >
            🗑️ Delete Selected ({selectedSubscriptions.length})
          </button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
          <div className="flex items-center">
            <div className="text-blue-600 text-3xl mr-4">🚌</div>
            <div>
              <p className="text-sm text-blue-600 font-medium">Total Subscriptions</p>
              <p className="text-2xl font-bold text-blue-800">{subscriptions.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-green-50 rounded-lg p-6 border border-green-200">
          <div className="flex items-center">
            <div className="text-green-600 text-3xl mr-4">✅</div>
            <div>
              <p className="text-sm text-green-600 font-medium">Active</p>
              <p className="text-2xl font-bold text-green-800">
                {subscriptions.filter(sub => sub.is_active).length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-red-50 rounded-lg p-6 border border-red-200">
          <div className="flex items-center">
            <div className="text-red-600 text-3xl mr-4">❌</div>
            <div>
              <p className="text-sm text-red-600 font-medium">Inactive</p>
              <p className="text-2xl font-bold text-red-800">
                {subscriptions.filter(sub => !sub.is_active).length}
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
              placeholder="Search subscriptions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex space-x-4">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Subscriptions</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <button
              onClick={handleSelectAll}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              {selectedSubscriptions.length === filteredSubscriptions.length ? 'Deselect All' : 'Select All'}
            </button>

            <button
              onClick={fetchSubscriptions}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Subscriptions List */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">
          Route Subscriptions ({filteredSubscriptions.length})
        </h3>

        {filteredSubscriptions.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-gray-500">
              {searchTerm || filterStatus !== 'all'
                ? 'No subscriptions match your search criteria'
                : 'No subscriptions found'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSubscriptions.map(subscription => (
              <SubscriptionCard key={subscription.id} subscription={subscription} />
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <SubscriptionEditModal
          subscription={editingSubscription}
          onClose={() => {
            setShowEditModal(false);
            setEditingSubscription(null);
          }}
          onUpdate={fetchSubscriptions}
        />
      )}
    </div>
  );
};

/**
 * Subscription Edit Modal Component
 */
const SubscriptionEditModal = ({ subscription, onClose, onUpdate }) => {
  const [formData, setFormData] = useState({
    pickup_location: subscription.pickup_location || '',
    pickup_latitude: subscription.pickup_latitude || '',
    pickup_longitude: subscription.pickup_longitude || '',
    route_name: subscription.route_name || '',
    departure_time: subscription.departure_time || '',
    notification_distance: subscription.notification_distance || 1,
    is_active: subscription.is_active || false,
    user_id: subscription.user_id || ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await axios.put(`${API}/admin/route-subscriptions/${subscription.id}`, formData);
      alert('Subscription updated successfully!');
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to update subscription:', error);
      alert('Failed to update subscription. Please try again.');
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-2xl font-bold text-gray-900 mb-6">Edit Route Subscription</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">User ID</label>
            <input
              type="text"
              value={formData.user_id}
              onChange={(e) => handleChange('user_id', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Pickup Location</label>
            <input
              type="text"
              value={formData.pickup_location}
              onChange={(e) => handleChange('pickup_location', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
              <input
                type="number"
                value={formData.pickup_latitude}
                onChange={(e) => handleChange('pickup_latitude', parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                step="0.000001"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
              <input
                type="number"
                value={formData.pickup_longitude}
                onChange={(e) => handleChange('pickup_longitude', parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                step="0.000001"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Route Name</label>
            <input
              type="text"
              value={formData.route_name}
              onChange={(e) => handleChange('route_name', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Departure Time</label>
            <input
              type="time"
              value={formData.departure_time}
              onChange={(e) => handleChange('departure_time', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notification Distance (km)</label>
            <input
              type="number"
              value={formData.notification_distance}
              onChange={(e) => handleChange('notification_distance', parseFloat(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              min="0.1"
              max="50"
              step="0.1"
              required
            />
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) => handleChange('is_active', e.target.checked)}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
            <label htmlFor="is_active" className="ml-2 text-sm text-gray-700">
              Active subscription
            </label>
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
              Update Subscription
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RouteSubscriptionManagement;