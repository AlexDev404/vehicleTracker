import React, { useState } from 'react';

/**
 * Request Approval Modal Component
 * Handles approval process for vehicle and advertisement requests
 */
const RequestApprovalModal = ({ isOpen, onClose, request, onApprove }) => {
  // Get today's date in YYYY-MM-DD format
  const today = new Date().toISOString().split('T')[0];
  
  const [approvalData, setApprovalData] = useState({
    gps_device_id: '',
    phone_number: '',
    date_started: today,
    monthly_cost: '25',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Prepare data for submission with proper formatting
      const submitData = { ...approvalData };
      
      // Convert monthly_cost to number if provided
      if (submitData.monthly_cost) {
        submitData.monthly_cost = parseFloat(submitData.monthly_cost);
      }
      
      // Date is already in YYYY-MM-DD format, which the backend will handle
      
      await onApprove(request.id, submitData);
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to approve request');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !request) return null;

  const isVehicleRequest = request.type === 'vehicle';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md">
        <div className="p-6">
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              Approve {isVehicleRequest ? 'Vehicle' : 'Advertisement'} Request
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ✕
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
              {error}
            </div>
          )}

          <div className="bg-gray-50 p-4 rounded-lg mb-4">
            <h3 className="font-semibold text-gray-800 mb-2">
              {isVehicleRequest ? 'Vehicle Details' : 'Advertisement Details'}:
            </h3>
            {isVehicleRequest ? (
              <div className="text-sm text-gray-600 space-y-1">
                <p><strong>Vehicle:</strong> {request.make} {request.model} ({request.year})</p>
                <p><strong>License:</strong> {request.license_plate}</p>
                <p><strong>Owner:</strong> {request.owner_name}</p>
                <p><strong>Email:</strong> {request.owner_email}</p>
                <p><strong>Phone:</strong> {request.owner_phone}</p>
              </div>
            ) : (
              <div className="text-sm text-gray-600 space-y-1">
                <p><strong>Title:</strong> {request.title}</p>
                <p><strong>Type:</strong> {request.ad_type}</p>
                <p><strong>Budget:</strong> ${request.total_budget}</p>
                <p><strong>Audience:</strong> {request.target_audience}</p>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isVehicleRequest && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    GPS Device ID *
                  </label>
                  <input
                    type="text"
                    value={approvalData.gps_device_id}
                    onChange={(e) => setApprovalData(prev => ({ ...prev, gps_device_id: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter GPS device ID"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Unique identifier for the GPS tracking device
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={approvalData.phone_number}
                    onChange={(e) => setApprovalData(prev => ({ ...prev, phone_number: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., +1-234-567-8900"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date Started
                  </label>
                  <input
                    type="date"
                    value={approvalData.date_started}
                    onChange={(e) => setApprovalData(prev => ({ ...prev, date_started: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Date when vehicle service starts
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Monthly Cost
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={approvalData.monthly_cost}
                    onChange={(e) => setApprovalData(prev => ({ ...prev, monthly_cost: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="25.00"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Monthly subscription cost for vehicle service
                  </p>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Approval Notes (Optional)
              </label>
              <textarea
                value={approvalData.notes}
                onChange={(e) => setApprovalData(prev => ({ ...prev, notes: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows="3"
                placeholder="Add any notes about the approval..."
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || (isVehicleRequest && !approvalData.gps_device_id)}
                className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Approving...' : 'Approve Request'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RequestApprovalModal;