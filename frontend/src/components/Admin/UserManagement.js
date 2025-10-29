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
 * Enhanced User Management Component
 * Comprehensive CRUD operations for all users
 */
const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterBusOwner, setFilterBusOwner] = useState('all');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  });
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0
  });
  const [filterInfo, setFilterInfo] = useState({
    status: 'all',
    search: '',
    filtered_total: 0
  });

  useEffect(() => {
    fetchUsers();
  }, [pagination.page]);

  useEffect(() => {
    // Reset to page 1 when filter status changes
    fetchUsers(1);
  }, [filterStatus, filterBusOwner]);

  useEffect(() => {
    // Debounced search - wait 500ms after user stops typing
    const timeoutId = setTimeout(() => {
      fetchUsers(1);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const fetchUsers = async (page = pagination.page) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        filter_status: filterStatus,
        filter_bus_owner: filterBusOwner,
        search: searchTerm
      });
      const response = await axios.get(`${API}/admin/users/all?${params}`);
      setUsers(response.data.users);
      setPagination(response.data.pagination);
      setStats(response.data.stats);
      setFilterInfo(response.data.filter);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setShowEditModal(true);
  };

  const handleDelete = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      try {
        await axios.delete(`${API}/admin/users/${userId}`);
        alert('User deleted successfully!');
        fetchUsers(pagination.page);
      } catch (error) {
        console.error('Failed to delete user:', error);
        alert('Failed to delete user. Please try again.');
      }
    }
  };

  const handleStatusToggle = async (userId, currentStatus) => {
    try {
      await axios.put(`${API}/admin/users/${userId}/status`, {
        is_active: !currentStatus
      });

      // Update local state
      setUsers(users.map(user =>
        user.id === userId
          ? { ...user, is_active: !currentStatus }
          : user
      ));

      alert(`User ${!currentStatus ? 'activated' : 'deactivated'} successfully!`);
    } catch (error) {
      console.error('Failed to update user status:', error);
      alert('Failed to update user status. Please try again.');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedUsers.length === 0) {
      alert('Please select users to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedUsers.length} users? This action cannot be undone.`)) {
      try {
        await axios.delete(`${API}/admin/bulk-delete`, {
          data: { type: 'users', ids: selectedUsers }
        });
        alert(`${selectedUsers.length} users deleted successfully!`);
        setSelectedUsers([]);
        fetchUsers(pagination.page);
      } catch (error) {
        console.error('Failed to delete users:', error);
        alert('Failed to delete users. Please try again.');
      }
    }
  };

  const handleSelectUser = (userId) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(users.map(user => user.id));
    }
  };

  // No need for client-side filtering since we're doing it server-side
  const filteredUsers = users;

  const UserCard = ({ user }) => (
    <div className="border rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          <input
            type="checkbox"
            checked={selectedUsers.includes(user.id)}
            onChange={() => handleSelectUser(user.id)}
            className="h-4 w-4 text-blue-600 rounded border-gray-300 flex-shrink-0"
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-lg text-gray-900 truncate">{user.email}</h3>
            <p className="text-sm text-gray-600 truncate">User ID: {user.id}</p>
          </div>
        </div>
        <div className="flex flex-col space-y-2 ml-4 flex-shrink-0">
          <button
            onClick={() => handleEdit(user)}
            className="text-blue-600 hover:text-blue-800 text-xs px-2 py-1 border border-blue-600 rounded hover:bg-blue-50 whitespace-nowrap"
          >
            ✏️ Edit
          </button>
          <button
            onClick={() => handleStatusToggle(user.id, user.is_active)}
            className={`text-xs px-2 py-1 rounded whitespace-nowrap ${user.is_active
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-green-600 text-white hover:bg-green-700'
              }`}
          >
            {user.is_active ? 'Deactivate' : 'Activate'}
          </button>
          <button
            onClick={() => handleDelete(user.id)}
            className="text-red-600 hover:text-red-800 text-xs px-2 py-1 border border-red-600 rounded hover:bg-red-50 whitespace-nowrap"
          >
            🗑️ Delete
          </button>
        </div>
      </div>

      <div className="space-y-2 text-sm text-gray-600">
        <div>
          <p className="font-medium text-gray-800">Status:</p>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.is_active
            ? 'bg-green-100 text-green-800'
            : 'bg-red-100 text-red-800'
            }`}>
            {user.is_active ? 'Active' : 'Inactive'}
          </span>
        </div>

        <div>
          <p className="font-medium text-gray-800">Registration Date:</p>
          <p>{formatTimestamp(user.created_at)}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-3">
          <div className="bg-blue-50 p-3 rounded">
            <p className="text-xs font-medium text-blue-800">Account Status</p>
            <p className="text-sm text-blue-700">
              {user.is_active ? 'Full access' : 'Account disabled'}
            </p>
          </div>
          <div className={`p-3 rounded ${user.is_bus_owner ? 'bg-orange-50' : 'bg-gray-50'}`}>
            <p className={`text-xs font-medium ${user.is_bus_owner ? 'text-orange-800' : 'text-gray-800'}`}>User Type</p>
            <p className={`text-sm ${user.is_bus_owner ? 'text-orange-700' : 'text-gray-700'}`}>
              {user.is_bus_owner ? '🚌 Bus Owner' : 'Standard User'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-4xl mb-4">👥</div>
          <p className="text-gray-600">Loading users...</p>
        </div>
      </div>
    );
  }

  const activeUsers = stats.active;
  const inactiveUsers = stats.inactive;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">User Management</h2>
          <p className="text-gray-600 mt-1">Comprehensive user editing and management</p>
        </div>
        {selectedUsers.length > 0 && (
          <button
            onClick={handleBulkDelete}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
          >
            🗑️ Delete Selected ({selectedUsers.length})
          </button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
          <div className="flex items-center">
            <div className="text-blue-600 text-3xl mr-4">👥</div>
            <div>
              <p className="text-sm text-blue-600 font-medium">Total Users</p>
              <p className="text-2xl font-bold text-blue-800">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-green-50 rounded-lg p-6 border border-green-200">
          <div className="flex items-center">
            <div className="text-green-600 text-3xl mr-4">✅</div>
            <div>
              <p className="text-sm text-green-600 font-medium">Active Users</p>
              <p className="text-2xl font-bold text-green-800">{activeUsers}</p>
            </div>
          </div>
        </div>

        <div className="bg-red-50 rounded-lg p-6 border border-red-200">
          <div className="flex items-center">
            <div className="text-red-600 text-3xl mr-4">❌</div>
            <div>
              <p className="text-sm text-red-600 font-medium">Inactive Users</p>
              <p className="text-2xl font-bold text-red-800">{inactiveUsers}</p>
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
              placeholder="Search users by email..."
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
              <option value="all">All Users</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>

            <select
              value={filterBusOwner}
              onChange={(e) => setFilterBusOwner(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All User Types</option>
              <option value="bus_owners">Bus Owners Only</option>
              <option value="shuttle_owners">Shuttle Owners Only</option>
              <option value="standard">Standard Users Only</option>
            </select>

            <button
              onClick={handleSelectAll}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              {selectedUsers.length === users.length ? 'Deselect All' : 'Select All'}
            </button>

            <button
              onClick={() => fetchUsers(1)}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Users List */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-gray-900">
            Users ({filterInfo.filtered_total} {filterStatus !== 'all' ? `${filterStatus} users` : 'total'})
          </h3>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-gray-500">
              {searchTerm || filterStatus !== 'all'
                ? 'No users match your search criteria'
                : 'No users found'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredUsers.map(user => (
              <UserCard key={user.id} user={user} />
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {pagination.pages > 1 && (
          <div className="mt-6 flex justify-between items-center">
            <div className="text-sm text-gray-600">
              Page {pagination.page} of {pagination.pages} ({filterInfo.filtered_total} {filterStatus !== 'all' ? `${filterStatus} users` : 'users'})
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => fetchUsers(1)}
                disabled={pagination.page === 1}
                className={`px-3 py-1 rounded text-sm ${
                  pagination.page === 1
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                First
              </button>
              <button
                onClick={() => fetchUsers(pagination.page - 1)}
                disabled={pagination.page === 1}
                className={`px-3 py-1 rounded text-sm ${
                  pagination.page === 1
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                Previous
              </button>

              {/* Page Numbers */}
              {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                let pageNum;
                if (pagination.pages <= 5) {
                  pageNum = i + 1;
                } else if (pagination.page <= 3) {
                  pageNum = i + 1;
                } else if (pagination.page >= pagination.pages - 2) {
                  pageNum = pagination.pages - 4 + i;
                } else {
                  pageNum = pagination.page - 2 + i;
                }

                return (
                  <button
                    key={pageNum}
                    onClick={() => fetchUsers(pageNum)}
                    className={`px-3 py-1 rounded text-sm ${
                      pagination.page === pageNum
                        ? 'bg-blue-800 text-white'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                onClick={() => fetchUsers(pagination.page + 1)}
                disabled={pagination.page === pagination.pages}
                className={`px-3 py-1 rounded text-sm ${
                  pagination.page === pagination.pages
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                Next
              </button>
              <button
                onClick={() => fetchUsers(pagination.pages)}
                disabled={pagination.page === pagination.pages}
                className={`px-3 py-1 rounded text-sm ${
                  pagination.page === pagination.pages
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                Last
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Management Tips */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">💡 User Management Tips</h3>
        <div className="text-sm text-gray-600 space-y-2">
          <p>• <strong>Deactivating users</strong> prevents them from logging in but preserves their data</p>
          <p>• <strong>Active users</strong> can access all features including vehicle registration and ad creation</p>
          <p>• <strong>User data</strong> including vehicles and requests are preserved even when accounts are deactivated</p>
          <p>• <strong>Search functionality</strong> helps you quickly find specific users by email address</p>
          <p>• <strong>Bulk operations</strong> allow efficient management of multiple user accounts</p>
          <p>• <strong>Full editing</strong> enables modification of user details, email, and passwords</p>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <UserEditModal
          user={editingUser}
          onClose={() => {
            setShowEditModal(false);
            setEditingUser(null);
          }}
          onUpdate={() => fetchUsers(pagination.page)}
        />
      )}
    </div>
  );
};

/**
 * User Edit Modal Component
 */
const UserEditModal = ({ user, onClose, onUpdate }) => {
  const [formData, setFormData] = useState({
    email: user.email || '',
    is_active: user.is_active || false,
    is_bus_owner: user.is_bus_owner || false,
    is_shuttle_owner: user.is_shuttle_owner || false,
    company_name: user.company_name || '',
    phone_number: user.phone_number || '',
    password: '',
    created_at: user.created_at?.substring(0, 16) || '' // for datetime-local input
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const updateData = { ...formData };
      if (!updateData.password) {
        delete updateData.password; // Don't update password if not provided
      }

      await axios.put(`${API}/admin/users/${user.id}`, updateData);
      alert('User updated successfully!');
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to update user:', error);
      alert('Failed to update user. Please try again.');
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
        <h3 className="text-2xl font-bold text-gray-900 mb-6">Edit User</h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              🔒 Change Password
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter new password (leave empty to keep current)"
            />
            <p className="text-xs text-gray-500 mt-1">
              Leave empty to keep current password. Minimum 6 characters required for new passwords.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Registration Date</label>
            <input
              type="datetime-local"
              value={formData.created_at}
              onChange={(e) => handleChange('created_at', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => handleChange('is_active', e.target.checked)}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="is_active" className="ml-2 text-sm text-gray-700">
                Active user account
              </label>
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_bus_owner"
                checked={formData.is_bus_owner}
                onChange={(e) => handleChange('is_bus_owner', e.target.checked)}
                className="h-4 w-4 text-orange-600 rounded border-gray-300"
              />
              <label htmlFor="is_bus_owner" className="ml-2 text-sm text-gray-700">
                🚌 Bus Owner (can create bus schedules)
              </label>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_shuttle_owner"
                checked={formData.is_shuttle_owner}
                onChange={(e) => handleChange('is_shuttle_owner', e.target.checked)}
                className="h-4 w-4 text-purple-600 rounded border-gray-300"
              />
              <label htmlFor="is_shuttle_owner" className="ml-2 text-sm text-gray-700">
                🚐 Shuttle Owner (can create shuttle schedules)
              </label>
            </div>
          </div>

          {(formData.is_bus_owner || formData.is_shuttle_owner) && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  value={formData.company_name}
                  onChange={(e) => handleChange('company_name', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter company name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={formData.phone_number}
                  onChange={(e) => handleChange('phone_number', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter phone number"
                />
              </div>
            </div>
          )}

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
              Update User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserManagement;