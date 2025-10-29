import React, { useState } from 'react';

/**
 * Advertisement Request Card Component
 * Displays individual advertisement request with actions
 */
const AdvertisementRequestCard = ({ request, onEdit, onApprove, onReject }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'approved': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatBudget = (budget) => {
    return `$${parseFloat(budget).toFixed(2)}`;
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-4 border-l-4 border-purple-500">
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-gray-800">
              {request.title}
            </h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(request.status)}`}>
              {request.status}
            </span>
          </div>
          
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-2">{request.content}</p>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Advertiser: {request.advertiser_name}</p>
                <p className="text-sm text-gray-600">Email: {request.advertiser_email}</p>
                <p className="text-sm text-gray-600">Phone: {request.advertiser_phone}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Type: {request.ad_type}</p>
                <p className="text-sm text-gray-600">Audience: {request.target_audience}</p>
                <p className="text-sm text-gray-600">Budget: {formatBudget(request.total_budget)}</p>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <p className="text-sm text-gray-600">
              Campaign: {new Date(request.start_date).toLocaleDateString()} - {new Date(request.end_date).toLocaleDateString()}
            </p>
            
            {request.click_url && (
              <p className="text-sm text-gray-600">
                Click URL: <a href={request.click_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                  {request.click_url}
                </a>
              </p>
            )}
          </div>

          {request.image_url && (
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Advertisement Image:</p>
              <img 
                src={request.image_url} 
                alt="Advertisement" 
                className="max-w-xs rounded-lg shadow-sm"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          )}

          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">
              Submitted: {new Date(request.created_at).toLocaleDateString()}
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
 * Advertisement Requests List Component
 * Displays all advertisement requests with filtering and actions
 */
const AdvertisementRequestsList = ({ requests, onEdit, onApprove, onReject }) => {
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const filteredRequests = requests.filter(request => {
    const statusMatch = statusFilter === 'all' || request.status === statusFilter;
    const typeMatch = typeFilter === 'all' || request.ad_type === typeFilter;
    return statusMatch && typeMatch;
  });

  const getStatusCount = (status) => {
    return requests.filter(req => req.status === status).length;
  };

  const getTypeCount = (type) => {
    return requests.filter(req => req.ad_type === type).length;
  };

  return (
    <div>
      {/* Header with stats */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">Advertisement Requests</h2>
          <div className="flex space-x-4 text-sm">
            <span className="text-yellow-600">Pending: {getStatusCount('pending')}</span>
            <span className="text-green-600">Approved: {getStatusCount('approved')}</span>
            <span className="text-red-600">Rejected: {getStatusCount('rejected')}</span>
          </div>
        </div>

        {/* Filter buttons */}
        <div className="flex flex-wrap gap-2">
          {/* Status filters */}
          <div className="flex space-x-2">
            <span className="text-sm text-gray-600 font-medium">Status:</span>
            {['all', 'pending', 'approved', 'rejected'].map(status => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  statusFilter === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>

          {/* Type filters */}
          <div className="flex space-x-2">
            <span className="text-sm text-gray-600 font-medium">Type:</span>
            {['all', 'banner', 'interstitial'].map(type => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  typeFilter === type
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Requests list */}
      <div className="space-y-4">
        {filteredRequests.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No advertisement requests found for current filters
          </div>
        ) : (
          filteredRequests.map(request => (
            <AdvertisementRequestCard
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

export default AdvertisementRequestsList;