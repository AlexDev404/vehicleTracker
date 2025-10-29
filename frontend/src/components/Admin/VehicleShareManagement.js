import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * Vehicle Share Management Component
 * Comprehensive CRUD operations for vehicle shares
 */
const VehicleShareManagement = () => {
  const [shares, setShares] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingShare, setEditingShare] = useState(null);
  const [selectedShares, setSelectedShares] = useState([]);

  useEffect(() => {
    fetchShares();
  }, []);

  const fetchShares = async () => {
    try {
      const response = await axios.get(`${API}/admin/vehicle-shares/all`);
      setShares(response.data);
    } catch (error) {
      console.error('Failed to fetch vehicle shares:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (share) => {
    setEditingShare(share);
    setShowEditModal(true);
  };

  const handleDelete = async (shareId) => {
    if (window.confirm('Are you sure you want to delete this vehicle share?')) {
      try {
        await axios.delete(`${API}/admin/vehicle-shares/${shareId}`);
        alert('Vehicle share deleted successfully!');
        fetchShares();
      } catch (error) {
        console.error('Failed to delete vehicle share:', error);
        alert('Failed to delete vehicle share. Please try again.');
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedShares.length === 0) {
      alert('Please select vehicle shares to delete');
      return;
    }

    if (window.confirm(`Are you sure you want to delete ${selectedShares.length} vehicle shares?`)) {
      try {
        await axios.delete(`${API}/admin/bulk-delete`, {
          data: { type: 'vehicle_shares', ids: selectedShares }
        });
        alert(`${selectedShares.length} vehicle shares deleted successfully!`);
        setSelectedShares([]);
        fetchShares();
      } catch (error) {
        console.error('Failed to delete vehicle shares:', error);
        alert('Failed to delete vehicle shares. Please try again.');
      }
    }
  };

  const handleSelectShare = (shareId) => {
    setSelectedShares(prev => 
      prev.includes(shareId) 
        ? prev.filter(id => id !== shareId)
        : [...prev, shareId]
    );
  };

  const handleSelectAll = () => {
    if (selectedShares.length === filteredShares.length) {
      setSelectedShares([]);
    } else {
      setSelectedShares(filteredShares.map(share => share.id));
    }
  };

  const filteredShares = shares.filter(share => {
    const matchesSearch = (
      share.shared_with_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      share.owner_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      share.vehicle_id?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    const matchesStatus = filterStatus === 'all' || 
                         (filterStatus === 'active' && !share.temporarily_disabled) ||
                         (filterStatus === 'disabled' && share.temporarily_disabled) ||
                         (filterStatus === 'all_times' && share.share_at_all_times);
    
    return matchesSearch && matchesStatus;
  });

  const ShareCard = ({ share }) => (
    <div className="border rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={selectedShares.includes(share.id)}
            onChange={() => handleSelectShare(share.id)}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <div className="flex-1">
            <h3 className="font-semibold text-lg text-gray-900">{share.shared_with_email}</h3>
            <p className="text-sm text-gray-600">Vehicle: {share.vehicle_id}</p>
          </div>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => handleEdit(share)}
            className="text-blue-600 hover:text-blue-800 text-sm px-3 py-1 border border-blue-600 rounded hover:bg-blue-50"
          >
            ✏️ Edit
          </button>
          <button
            onClick={() => handleDelete(share.id)}
            className="text-red-600 hover:text-red-800 text-sm px-3 py-1 border border-red-600 rounded hover:bg-red-50"
          >
            🗑️ Delete
          </button>
        </div>
      </div>
      
      <div className="space-y-3 text-sm">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-medium text-gray-800">Owner:</p>
            <p className="text-gray-600">{share.owner_id}</p>
          </div>
          <div>
            <p className="font-medium text-gray-800">Shared User:</p>
            <p className="text-gray-600">{share.shared_with_user_id}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="font-medium text-gray-800">Status:</p>
            <span className={`px-2 py-1 rounded-full text-xs ${
              share.temporarily_disabled ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
            }`}>
              {share.temporarily_disabled ? 'Disabled' : 'Active'}
            </span>
          </div>
          <div>
            <p className="font-medium text-gray-800">All Times:</p>
            <span className={`px-2 py-1 rounded-full text-xs ${
              share.share_at_all_times ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
            }`}>
              {share.share_at_all_times ? 'Yes' : 'Scheduled'}
            </span>
          </div>
        </div>
        
        {share.message && (
          <div>
            <p className="font-medium text-gray-800">Message:</p>
            <p className="text-gray-600 text-xs">{share.message}</p>
          </div>
        )}
        
        {share.schedule && !share.share_at_all_times && (
          <div>
            <p className="font-medium text-gray-800">Schedule:</p>
            <div className="text-xs text-gray-600 mt-1">
              {Object.entries(share.schedule).map(([day, dayData]) => (
                dayData && (
                  <div key={day} className="mb-1">
                    <span className="capitalize font-medium">{day}:</span>
                    <div className="ml-2">
                      {/* Handle new time_ranges format */}
                      {dayData.time_ranges && Array.isArray(dayData.time_ranges) ? (
                        dayData.time_ranges.map((range, index) => (
                          <div key={index} className="text-xs">
                            • {range.start_time} - {range.end_time}
                          </div>
                        ))
                      ) : (
                        /* Handle legacy format */
                        <div className="text-xs">
                          • {dayData.start_time || dayData.start} - {dayData.end_time || dayData.end}
                        </div>
                      )}
                    </div>
                  </div>
                )
              ))}
            </div>
          </div>
        )}
        
        <div className="text-xs text-gray-500">
          <p>Created: {new Date(share.created_at).toLocaleDateString()}</p>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-4xl mb-4">🤝</div>
          <p className="text-gray-600">Loading vehicle shares...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Vehicle Share Management</h2>
          <p className="text-gray-600 mt-1">Manage vehicle sharing permissions and schedules</p>
        </div>
        {selectedShares.length > 0 && (
          <button
            onClick={handleBulkDelete}
            className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
          >
            🗑️ Delete Selected ({selectedShares.length})
          </button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
          <div className="flex items-center">
            <div className="text-blue-600 text-3xl mr-4">🤝</div>
            <div>
              <p className="text-sm text-blue-600 font-medium">Total Shares</p>
              <p className="text-2xl font-bold text-blue-800">{shares.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-green-50 rounded-lg p-6 border border-green-200">
          <div className="flex items-center">
            <div className="text-green-600 text-3xl mr-4">✅</div>
            <div>
              <p className="text-sm text-green-600 font-medium">Active</p>
              <p className="text-2xl font-bold text-green-800">
                {shares.filter(share => !share.temporarily_disabled).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-purple-50 rounded-lg p-6 border border-purple-200">
          <div className="flex items-center">
            <div className="text-purple-600 text-3xl mr-4">🕰️</div>
            <div>
              <p className="text-sm text-purple-600 font-medium">All Times</p>
              <p className="text-2xl font-bold text-purple-800">
                {shares.filter(share => share.share_at_all_times).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-red-50 rounded-lg p-6 border border-red-200">
          <div className="flex items-center">
            <div className="text-red-600 text-3xl mr-4">❌</div>
            <div>
              <p className="text-sm text-red-600 font-medium">Disabled</p>
              <p className="text-2xl font-bold text-red-800">
                {shares.filter(share => share.temporarily_disabled).length}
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
              placeholder="Search vehicle shares..."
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
              <option value="all">All Shares</option>
              <option value="active">Active Only</option>
              <option value="disabled">Disabled Only</option>
              <option value="all_times">All Times Only</option>
            </select>
            
            <button
              onClick={handleSelectAll}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              {selectedShares.length === filteredShares.length ? 'Deselect All' : 'Select All'}
            </button>
            
            <button
              onClick={fetchShares}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Shares List */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">
          Vehicle Shares ({filteredShares.length})
        </h3>
        
        {filteredShares.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-gray-500">
              {searchTerm || filterStatus !== 'all' 
                ? 'No vehicle shares match your search criteria' 
                : 'No vehicle shares found'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredShares.map(share => (
              <ShareCard key={share.id} share={share} />
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <ShareEditModal
          share={editingShare}
          onClose={() => {
            setShowEditModal(false);
            setEditingShare(null);
          }}
          onUpdate={fetchShares}
        />
      )}
    </div>
  );
};

/**
 * Share Edit Modal Component
 */
const ShareEditModal = ({ share, onClose, onUpdate }) => {
  const [formData, setFormData] = useState({
    vehicle_id: share.vehicle_id || '',
    owner_id: share.owner_id || '',
    shared_with_user_id: share.shared_with_user_id || '',
    shared_with_email: share.shared_with_email || '',
    share_at_all_times: share.share_at_all_times || false,
    message: share.message || '',
    temporarily_disabled: share.temporarily_disabled || false,
    schedule: share.schedule || {
      monday: null,
      tuesday: null,
      wednesday: null,
      thursday: null,
      friday: null,
      saturday: null,
      sunday: null
    }
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      await axios.put(`${API}/admin/vehicle-shares/${share.id}`, formData);
      alert('Vehicle share updated successfully!');
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to update vehicle share:', error);
      alert('Failed to update vehicle share. Please try again.');
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleScheduleChange = (day, timeType, value) => {
    setFormData(prev => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        [day]: prev.schedule[day] ? {
          ...prev.schedule[day],
          [timeType]: value
        } : (timeType === 'start' ? { start: value, end: '' } : { start: '', end: value })
      }
    }));
  };

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-2xl font-bold text-gray-900 mb-6">Edit Vehicle Share</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle ID</label>
              <input
                type="text"
                value={formData.vehicle_id}
                onChange={(e) => handleChange('vehicle_id', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Owner ID</label>
              <input
                type="text"
                value={formData.owner_id}
                onChange={(e) => handleChange('owner_id', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shared With User ID</label>
              <input
                type="text"
                value={formData.shared_with_user_id}
                onChange={(e) => handleChange('shared_with_user_id', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shared With Email</label>
              <input
                type="email"
                value={formData.shared_with_email}
                onChange={(e) => handleChange('shared_with_email', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
            <textarea
              value={formData.message}
              onChange={(e) => handleChange('message', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
            />
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="share_at_all_times"
                checked={formData.share_at_all_times}
                onChange={(e) => handleChange('share_at_all_times', e.target.checked)}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="share_at_all_times" className="ml-2 text-sm text-gray-700">
                Share at all times
              </label>
            </div>
            
            <div className="flex items-center">
              <input
                type="checkbox"
                id="temporarily_disabled"
                checked={formData.temporarily_disabled}
                onChange={(e) => handleChange('temporarily_disabled', e.target.checked)}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="temporarily_disabled" className="ml-2 text-sm text-gray-700">
                Temporarily disabled
              </label>
            </div>
          </div>
          
          {!formData.share_at_all_times && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">Weekly Schedule</label>
              <div className="space-y-2">
                {days.map(day => (
                  <div key={day} className="flex items-center space-x-4">
                    <div className="w-20 text-sm font-medium text-gray-700 capitalize">{day}</div>
                    <input
                      type="time"
                      value={formData.schedule[day]?.start || ''}
                      onChange={(e) => handleScheduleChange(day, 'start', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-gray-500">to</span>
                    <input
                      type="time"
                      value={formData.schedule[day]?.end || ''}
                      onChange={(e) => handleScheduleChange(day, 'end', e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                ))}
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
              Update Share
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VehicleShareManagement;