import React, { useState } from 'react';
import useRequests from '../../hooks/useRequests';
import VehicleRequestsList from './VehicleRequestsList';
import AdvertisementRequestsList from './AdvertisementRequestsList';
import RequestEditModal from './RequestEditModal';
import RequestApprovalModal from './RequestApprovalModal';

/**
 * Refactored Request Management Component
 * Main component that orchestrates all request management functionality
 */
const RequestManagement = () => {
  const {
    vehicleRequests,
    adRequests,
    loading,
    error,
    updateVehicleRequest,
    approveVehicleRequest,
    rejectVehicleRequest,
    updateAdvertisementRequest,
    approveAdvertisementRequest,
    rejectAdvertisementRequest
  } = useRequests();

  const [activeTab, setActiveTab] = useState('vehicles');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [currentRequest, setCurrentRequest] = useState(null);

  // Modal handlers
  const handleEdit = (request, type) => {
    setCurrentRequest({ ...request, type });
    setShowEditModal(true);
  };

  const handleApprove = (request, type) => {
    setCurrentRequest({ ...request, type });
    setShowApprovalModal(true);
  };

  const handleReject = async (requestId, type) => {
    const confirmReject = window.confirm('Are you sure you want to reject this request?');
    if (!confirmReject) return;

    try {
      if (type === 'vehicle') {
        await rejectVehicleRequest(requestId, 'Request rejected by admin');
      } else {
        await rejectAdvertisementRequest(requestId, 'Request rejected by admin');
      }
    } catch (error) {
      console.error('Failed to reject request:', error);
      alert('Failed to reject request. Please try again.');
    }
  };

  // Save handlers
  const handleSaveRequest = async (formData) => {
    const { id, type, ...updateData } = formData;
    
    if (type === 'vehicle') {
      await updateVehicleRequest(id, updateData);
    } else {
      await updateAdvertisementRequest(id, updateData);
    }
  };

  const handleApproveRequest = async (requestId, approvalData) => {
    if (currentRequest.type === 'vehicle') {
      await approveVehicleRequest(requestId, approvalData);
    } else {
      await approveAdvertisementRequest(requestId, approvalData);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Request Management</h1>
        <p className="text-gray-600">
          Review and manage vehicle registration and advertisement requests
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('vehicles')}
              className={`py-4 px-6 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'vehicles'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Vehicle Requests ({vehicleRequests.length})
            </button>
            <button
              onClick={() => setActiveTab('advertisements')}
              className={`py-4 px-6 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'advertisements'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Advertisement Requests ({adRequests.length})
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'vehicles' ? (
            <VehicleRequestsList
              requests={vehicleRequests}
              onEdit={(request) => handleEdit(request, 'vehicle')}
              onApprove={(request) => handleApprove(request, 'vehicle')}
              onReject={(requestId) => handleReject(requestId, 'vehicle')}
            />
          ) : (
            <AdvertisementRequestsList
              requests={adRequests}
              onEdit={(request) => handleEdit(request, 'advertisement')}
              onApprove={(request) => handleApprove(request, 'advertisement')}
              onReject={(requestId) => handleReject(requestId, 'advertisement')}
            />
          )}
        </div>
      </div>

      {/* Modals */}
      <RequestEditModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        request={currentRequest}
        onSave={handleSaveRequest}
      />

      <RequestApprovalModal
        isOpen={showApprovalModal}
        onClose={() => setShowApprovalModal(false)}
        request={currentRequest}
        onApprove={handleApproveRequest}
      />
    </div>
  );
};

export default RequestManagement;