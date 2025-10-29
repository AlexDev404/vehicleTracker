/*
 * Enhanced Subscriptions View Component
 * 
 * Display and manage user's enhanced route subscriptions with:
 * - List of active and inactive subscriptions
 * - Toggle subscription status
 * - Edit subscription details
 * - View subscription analytics
 * 
 * USAGE: Replace or complement existing SubscriptionsView.js
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../../utils/config';
// Add this debug line to see what API is
// console.log('EnhancedSubscriptionsView API:', API);

const API_URL = API || 'https://rideya.bz/api';

import EnhancedRouteSubscriptionForm from '../Forms/EnhancedRouteSubscriptionForm';

const EnhancedSubscriptionsView = ({ enableSwipe, disableSwipe }) => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [towns, setTowns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingSubscription, setEditingSubscription] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');

  const anyModalOpen = showCreateForm || editingSubscription;

  useEffect(() => {
    if (!enableSwipe || !disableSwipe) return;   // parent didn’t pass helpers
    anyModalOpen ? disableSwipe() : enableSwipe();
  }, [anyModalOpen, enableSwipe, disableSwipe]);

  useEffect(() => {
    loadTowns();
  }, []);

  useEffect(() => {
    loadSubscriptions();
  }, [filterStatus]);

  const loadSubscriptions = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();

      if (filterStatus !== 'all') {
        params.append('is_active', filterStatus === 'active');
      }

      const token =
        localStorage.getItem('token') ||   // present only if “Remember me”
        sessionStorage.getItem('token');        // present for normal log-ins

      if (!token) {
        setError('You are not signed-in.  Please log in again.');
        setLoading(false);
        return;
      }
      const response = await axios.get(`${API_URL}/enhanced-subscriptions?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      setSubscriptions(response.data);
      setError('');
    } catch (error) {
      console.error('Error loading subscriptions:', error);
      setError('Failed to load subscriptions');
    } finally {
      setLoading(false);
    }
  };

  // In EnhancedSubscriptionsView.js, update the loadTowns function:
  const loadTowns = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/public/towns?is_active=true&sort_by=sequence_number`
      );
      setTowns(response.data);
    } catch (error) {
      console.error('Error loading towns:', error);
      setTowns([]);
    }
  };

  const getTownName = (townId) => {
    const town = towns.find(t => t.id === townId);
    return town ? town.name : 'Unknown Town';
  };

  const handleToggleSubscription = async (subscriptionId) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await axios.post(`${API}/enhanced-subscriptions/${subscriptionId}/toggle`, {}, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      setSuccess(response.data.message);
      await loadSubscriptions();
    } catch (error) {
      console.error('Error toggling subscription:', error);
      setError(error.response?.data?.detail || 'Failed to toggle subscription');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSubscription = async (subscriptionId, routeName) => {
    if (!window.confirm(`Are you sure you want to delete the subscription for "${routeName}"?`)) {
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken') || localStorage.getItem('token') || sessionStorage.getItem('token');
      await axios.delete(`${API}/enhanced-subscriptions/${subscriptionId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      setSuccess('Subscription deleted successfully');
      await loadSubscriptions();
    } catch (error) {
      console.error('Error deleting subscription:', error);
      setError(error.response?.data?.detail || 'Failed to delete subscription');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubscription = () => {
    setShowCreateForm(true);
    setEditingSubscription(null);
  };

  const handleEditSubscription = (subscription) => {
    setEditingSubscription(subscription);
    setShowCreateForm(true);
  };

  const handleFormClose = () => {
    setShowCreateForm(false);
    setEditingSubscription(null);
  };

  const handleFormSubmit = async () => {
    setShowCreateForm(false);
    setEditingSubscription(null);
    await loadSubscriptions();
  };

  const formatTimeWindows = (timeWindows) => {
    const enabled = timeWindows.filter(tw => tw.is_enabled);
    return enabled.map(tw => `${tw.start_time}-${tw.end_time}`).join(', ');
  };

  const formatDaysOfWeek = (daysOfWeek) => {
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const dayAbbrevs = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return days
      .filter(day => daysOfWeek[day])
      .map(day => dayAbbrevs[days.indexOf(day)])
      .join(', ');
  };

  const getStatusColor = (subscription) => {
    if (!subscription.is_active) return 'text-red-600';
    return 'text-green-600';
  };

  const getStatusBadge = (subscription) => {
    if (!subscription.is_active) {
      return <span className="bg-red-100 text-red-800 text-xs font-medium px-2 py-1 rounded">Inactive</span>;
    }
    return <span className="bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded">Active</span>;
  };

  return (
    <div className="enhanced-subscriptions-view">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Enhanced Pickup Alerts</h2>
          <p className="text-gray-600">Manage your smart <strong>bus</strong> notifications with advanced scheduling</p>
        </div>
        <button
          onClick={handleCreateSubscription}
          disabled={loading}
          className="mt-4 sm:mt-0 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          + Create Pickup Alert
        </button>
      </div>

      {/* Filters */}
      <div className="mb-6">
        <div className="flex space-x-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Subscriptions</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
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

      {/* Subscriptions List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading subscriptions...</p>
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 text-6xl mb-4">🚌</div>
          <h3 className="text-xl font-medium text-gray-900 mb-2">No Enhanced Subscriptions</h3>
          <p className="text-gray-600 mb-6">
            Create your first enhanced subscription to get smart notifications when buses approach your pickup location.
          </p>
          <button
            onClick={handleCreateSubscription}
            className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            Create Your First Subscription
          </button>
        </div>
      ) : (
        <div className="grid gap-6">
          {subscriptions.map((subscription) => (
            <div key={subscription.id} className={`bg-white rounded-lg shadow-md border-l-4 ${subscription.is_active ? 'border-green-500' : 'border-red-500'
              }`}>
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {getTownName(subscription.origin_town_id)} → {getTownName(subscription.destination_town_id)}
                      </h3>
                      {getStatusBadge(subscription)}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-gray-600">
                      <div>
                        <span className="font-medium text-gray-700">📍 Location:</span>
                        <p>{subscription.pickup_location?.lat?.toFixed(4) ?? '—'}, &nbsp; {subscription.pickup_location?.lng?.toFixed(4) ?? '—'} </p>
                      </div>

                      <div>
                        <span className="font-medium text-gray-700">⏰ Times:</span>
                        <p>{formatTimeWindows(subscription.time_windows)}</p>
                      </div>

                      <div>
                        <span className="font-medium text-gray-700">📅 Days:</span>
                        <p>{formatDaysOfWeek(subscription.days_of_week)}</p>
                      </div>

                      <div>
                        <span className="font-medium text-gray-700">🔔 Distance:</span>
                        <p>{subscription.notification_preferences.distance_miles} miles ({subscription.notification_preferences.estimated_arrival_time || 'Auto'} min)</p>
                      </div>
                    </div>

                    {subscription.notification_preferences.custom_message && (
                      <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded-md">
                        <span className="font-medium text-blue-800 text-sm">Custom Message:</span>
                        <p className="text-blue-700 text-sm">{subscription.notification_preferences.custom_message}</p>
                      </div>
                    )}

                    <div className="mt-3 flex items-center space-x-4 text-xs text-gray-500">
                      <span>Created: {new Date(subscription.created_at).toLocaleDateString()}</span>
                      <span>Notifications sent: {subscription.notification_count}</span>
                      {subscription.last_notification_sent && (
                        <span>Last notification: {new Date(subscription.last_notification_sent).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col space-y-2 ml-4">
                    <button
                      onClick={() => handleToggleSubscription(subscription.id)}
                      disabled={loading}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${subscription.is_active
                        ? 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                        : 'bg-green-100 text-green-800 hover:bg-green-200'
                        }`}
                    >
                      {subscription.is_active ? 'Pause' : 'Activate'}
                    </button>

                    <button
                      onClick={() => handleEditSubscription(subscription)}
                      className="px-3 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-md hover:bg-blue-200 transition-colors"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDeleteSubscription(
                        subscription.id,
                        `${getTownName(subscription.origin_town_id)} → ${getTownName(subscription.destination_town_id)}`
                      )}
                      className="px-3 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-md hover:bg-red-200 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Notification Settings Summary */}
                <div className="border-t border-gray-200 pt-4">
                  <div className="flex items-center space-x-6 text-xs text-gray-600">
                    <div className="flex items-center">
                      <span className={`w-2 h-2 rounded-full mr-2 ${subscription.notification_preferences.sound_enabled ? 'bg-green-500' : 'bg-gray-300'
                        }`}></span>
                      Sound
                    </div>
                    <div className="flex items-center">
                      <span className={`w-2 h-2 rounded-full mr-2 ${subscription.notification_preferences.vibration_enabled ? 'bg-green-500' : 'bg-gray-300'
                        }`}></span>
                      Vibration
                    </div>
                    <div className="flex items-center">
                      <span className={`w-2 h-2 rounded-full mr-2 ${subscription.notification_preferences.is_enabled ? 'bg-green-500' : 'bg-gray-300'
                        }`}></span>
                      Notifications {subscription.notification_preferences.is_enabled ? 'Enabled' : 'Disabled'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Form Modal */}
      {showCreateForm && (
        <EnhancedRouteSubscriptionForm
          subscription={editingSubscription}
          onClose={handleFormClose}
          onSubmit={handleFormSubmit}
        />
      )}
    </div>
  );
};

export default EnhancedSubscriptionsView;