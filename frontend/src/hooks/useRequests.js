import { useState, useEffect } from 'react';
import { requestService } from '../services/requestService';

/**
 * Custom hook for managing admin requests
 * Handles loading, fetching, and CRUD operations for vehicle and advertisement requests
 */
export const useRequests = () => {
  const [vehicleRequests, setVehicleRequests] = useState([]);
  const [adRequests, setAdRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [vehicleResponse, adResponse] = await Promise.all([
        requestService.getVehicleRequests(),
        requestService.getAdvertisementRequests()
      ]);
      
      setVehicleRequests(vehicleResponse);
      setAdRequests(adResponse);
    } catch (err) {
      console.error('Failed to fetch requests:', err);
      setError('Failed to fetch requests. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Vehicle request operations
  const updateVehicleRequest = async (requestId, updateData) => {
    try {
      const response = await requestService.updateVehicleRequest(requestId, updateData);
      
      // Update local state
      setVehicleRequests(prev => 
        prev.map(req => req.id === requestId ? { ...req, ...updateData } : req)
      );
      
      return response;
    } catch (err) {
      console.error('Failed to update vehicle request:', err);
      throw err;
    }
  };

  const approveVehicleRequest = async (requestId, approvalData) => {
    try {
      const response = await requestService.approveVehicleRequest(requestId, approvalData);
      
      // Update local state
      setVehicleRequests(prev => 
        prev.map(req => req.id === requestId ? { ...req, status: 'approved' } : req)
      );
      
      return response;
    } catch (err) {
      console.error('Failed to approve vehicle request:', err);
      throw err;
    }
  };

  const rejectVehicleRequest = async (requestId, reason) => {
    try {
      const response = await requestService.rejectVehicleRequest(requestId, reason);
      
      // Update local state
      setVehicleRequests(prev => 
        prev.map(req => req.id === requestId ? { ...req, status: 'rejected' } : req)
      );
      
      return response;
    } catch (err) {
      console.error('Failed to reject vehicle request:', err);
      throw err;
    }
  };

  // Advertisement request operations
  const updateAdvertisementRequest = async (requestId, updateData) => {
    try {
      const response = await requestService.updateAdvertisementRequest(requestId, updateData);
      
      // Update local state
      setAdRequests(prev => 
        prev.map(req => req.id === requestId ? { ...req, ...updateData } : req)
      );
      
      return response;
    } catch (err) {
      console.error('Failed to update advertisement request:', err);
      throw err;
    }
  };

  const approveAdvertisementRequest = async (requestId, approvalData) => {
    try {
      const response = await requestService.approveAdvertisementRequest(requestId, approvalData);
      
      // Update local state
      setAdRequests(prev => 
        prev.map(req => req.id === requestId ? { ...req, status: 'approved' } : req)
      );
      
      return response;
    } catch (err) {
      console.error('Failed to approve advertisement request:', err);
      throw err;
    }
  };

  const rejectAdvertisementRequest = async (requestId, reason) => {
    try {
      const response = await requestService.rejectAdvertisementRequest(requestId, reason);
      
      // Update local state
      setAdRequests(prev => 
        prev.map(req => req.id === requestId ? { ...req, status: 'rejected' } : req)
      );
      
      return response;
    } catch (err) {
      console.error('Failed to reject advertisement request:', err);
      throw err;
    }
  };

  return {
    // State
    vehicleRequests,
    adRequests,
    loading,
    error,
    
    // Actions
    fetchRequests,
    updateVehicleRequest,
    approveVehicleRequest,
    rejectVehicleRequest,
    updateAdvertisementRequest,
    approveAdvertisementRequest,
    rejectAdvertisementRequest
  };
};

export default useRequests;