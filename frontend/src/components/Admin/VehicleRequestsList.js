import React, { useState } from 'react';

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
 * Vehicle Request Card Component
 * Displays individual vehicle request with actions
 */
const VehicleRequestCard = ({ request, onEdit, onApprove, onReject }) => {
  const [showActions, setShowActions] = useState(false);

  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-4 border-l-4 border-blue-500">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-gray-800">
              {request.make} {request.model} ({request.year})
            </h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
              {request.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="text-sm text-gray-600">Owner: {request.owner_name}</p>
              <p className="text-sm text-gray-600">Email: {request.owner_email}</p>
              <p className="text-sm text-gray-600">Phone: {request.owner_phone}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">License: {request.license_plate}</p>
              <p className="text-sm text-gray-600">Color: {request.color}</p>
              <p className="text-sm text-gray-600">Type: {request.vehicle_type}</p>
            </div>
          </div>

          {request.owner_address && (
            <div className="mb-4">
              <p className="text-sm text-gray-600">Address: {request.owner_address}</p>
            </div>
          )}

          {request.gps_device_id && (
            <div className="mb-4">
              <p className="text-sm text-gray-600">GPS Device: {request.gps_device_id}</p>
            </div>
          )}

          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">
              Submitted: {formatTimestamp(request.created_at)}
            </p>
            <div className="flex space-x-2">
              <button
                onClick={() => onEdit(request)}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Edit
              </button>

              {request.status === 'pending' && (
                <>
                  <button
                    onClick={() => onApprove(request)}
                    className="text-green-600 hover:text-green-800 text-sm font-medium"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => onReject(request.id)}
                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    Reject
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Vehicle Requests List Component
 * Displays all vehicle requests with filtering and actions
 */
const VehicleRequestsList = ({ requests, onEdit, onApprove, onReject }) => {
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredRequests = requests.filter(request =>
    statusFilter === 'all' || request.status === statusFilter
  );

  const getStatusCount = (status) => {
    return requests.filter(req => req.status === status).length;
  };

  return (
    <div>
      {/* Header with stats */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">Vehicle Requests</h2>
          <div className="flex space-x-4 text-sm">
            <span className="text-yellow-600">Pending: {getStatusCount('pending')}</span>
            <span className="text-green-600">Approved: {getStatusCount('approved')}</span>
            <span className="text-red-600">Rejected: {getStatusCount('rejected')}</span>
          </div>
        </div>

        {/* Filter buttons */}
        <div className="flex space-x-2">
          {['all', 'pending', 'approved', 'rejected'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${statusFilter === status
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Requests list */}
      <div className="space-y-4">
        {filteredRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No vehicle requests found for status: {statusFilter}
          </div>
        ) : (
          filteredRequests.map(request => (
            <VehicleRequestCard
              key={request.id}
              request={request}
              onEdit={onEdit}
              onApprove={onApprove}
              onReject={onReject}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default VehicleRequestsList;