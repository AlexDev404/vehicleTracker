import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * Comprehensive Admin Dashboard
 * Main dashboard with statistics and quick access to admin functions
 */
const AdminDashboard = ({ onNavigate }) => {
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsResponse, reportsResponse] = await Promise.all([
        axios.get(`${API}/admin/dashboard/stats`),
        axios.get(`${API}/admin/reports/summary`)
      ]);
      
      setStats(statsResponse.data);
      setReports(reportsResponse.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAction = (tabId) => {
    if (onNavigate) {
      onNavigate(tabId);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-4xl mb-4">⚡</div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Dashboard Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900">Admin Dashboard</h2>
        <p className="text-gray-600 mt-1">Comprehensive overview of your vehicle tracking system</p>
      </div>

      {/* Key Statistics */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Users Stats */}
          <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
            <div className="flex items-center">
              <div className="text-blue-600 text-3xl mr-4">👥</div>
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Users</p>
                <p className="text-2xl font-bold text-blue-800">{stats.users.total}</p>
                <p className="text-xs text-blue-600">{stats.users.active} active, {stats.users.inactive} inactive</p>
              </div>
            </div>
          </div>

          {/* Vehicles Stats */}
          <div className="bg-green-50 rounded-lg p-6 border border-green-200">
            <div className="flex items-center">
              <div className="text-green-600 text-3xl mr-4">🚗</div>
              <div>
                <p className="text-sm text-green-600 font-medium">Total Vehicles</p>
                <p className="text-2xl font-bold text-green-800">{stats.vehicles.total}</p>
                <p className="text-xs text-green-600">{stats.vehicles.buses} buses, {stats.vehicles.private} private</p>
              </div>
            </div>
          </div>

          {/* Pending Requests */}
          <div className="bg-yellow-50 rounded-lg p-6 border border-yellow-200">
            <div className="flex items-center">
              <div className="text-yellow-600 text-3xl mr-4">⏳</div>
              <div>
                <p className="text-sm text-yellow-600 font-medium">Pending Requests</p>
                <p className="text-2xl font-bold text-yellow-800">
                  {(stats.requests.pending_vehicles || 0) + (stats.requests.pending_ads || 0)}
                </p>
                <p className="text-xs text-yellow-600">
                  {stats.requests.pending_vehicles} vehicles, {stats.requests.pending_ads} ads
                </p>
              </div>
            </div>
          </div>

          {/* Email Stats */}
          <div className="bg-purple-50 rounded-lg p-6 border border-purple-200">
            <div className="flex items-center">
              <div className="text-purple-600 text-3xl mr-4">📧</div>
              <div>
                <p className="text-sm text-purple-600 font-medium">Email Notifications</p>
                <p className="text-2xl font-bold text-purple-800">{stats.emails.total}</p>
                <p className="text-xs text-purple-600">
                  {stats.emails.successful} sent, {stats.emails.failed} failed
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Activity */}
      {reports && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">📊 Recent Activity</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* This Week */}
            <div>
              <h4 className="font-medium text-gray-800 mb-3">This Week</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">New Users:</span>
                  <span className="font-medium">{reports.activity.new_users_week}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Vehicle Requests:</span>
                  <span className="font-medium">{reports.activity.new_vehicle_requests_week}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Ad Requests:</span>
                  <span className="font-medium">{reports.activity.new_ad_requests_week}</span>
                </div>
              </div>
            </div>

            {/* This Month */}
            <div>
              <h4 className="font-medium text-gray-800 mb-3">This Month</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">New Users:</span>
                  <span className="font-medium">{reports.activity.new_users_month}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Vehicle Requests:</span>
                  <span className="font-medium">{reports.activity.new_vehicle_requests_month}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Ad Requests:</span>
                  <span className="font-medium">{reports.activity.new_ad_requests_month}</span>
                </div>
              </div>
            </div>

            {/* Pending Items */}
            <div>
              <h4 className="font-medium text-gray-800 mb-3">⚠️ Action Required</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-red-600">Pending Vehicle Requests:</span>
                  <span className="font-bold text-red-700">{reports.pending.vehicle_requests}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-red-600">Pending Ad Requests:</span>
                  <span className="font-bold text-red-700">{reports.pending.ad_requests}</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="text-red-600 font-medium">Total Pending:</span>
                  <span className="font-bold text-red-700">{reports.pending.total}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">⚡ Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div 
            className="text-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            onClick={() => handleQuickAction('vehicles')}
          >
            <div className="text-3xl mb-2">🚗</div>
            <h4 className="font-medium text-gray-800">Manage Vehicles</h4>
            <p className="text-xs text-gray-600 mt-1">View and edit vehicle records</p>
          </div>
          
          <div 
            className="text-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            onClick={() => handleQuickAction('requests')}
          >
            <div className="text-3xl mb-2">📋</div>
            <h4 className="font-medium text-gray-800">Review Requests</h4>
            <p className="text-xs text-gray-600 mt-1">Approve/reject pending requests</p>
          </div>
          
          <div 
            className="text-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            onClick={() => handleQuickAction('users')}
          >
            <div className="text-3xl mb-2">👥</div>
            <h4 className="font-medium text-gray-800">Manage Users</h4>
            <p className="text-xs text-gray-600 mt-1">View and manage user accounts</p>
          </div>
          
          <div 
            className="text-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            onClick={() => handleQuickAction('email-logs')}
          >
            <div className="text-3xl mb-2">📧</div>
            <h4 className="font-medium text-gray-800">Email Logs</h4>
            <p className="text-xs text-gray-600 mt-1">View notification history</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;