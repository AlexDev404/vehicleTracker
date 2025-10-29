import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Get authentication token from localStorage or sessionStorage
// For admin requests, use adminToken; for user requests, use token
const getAuthToken = () => {
  return localStorage.getItem('adminToken') || localStorage.getItem('token') || sessionStorage.getItem('token');
};

// Common headers for authenticated requests
const getAuthHeaders = () => ({
  headers: {
    Authorization: `Bearer ${getAuthToken()}`
  }
});

/**
 * Request Management API Service
 * Handles all API calls related to admin request management
 */
export const requestService = {
  // Vehicle Requests
  async getVehicleRequests() {
    const response = await axios.get(`${API}/admin/requests/vehicles`, getAuthHeaders());
    return response.data;
  },

  async updateVehicleRequest(requestId, updateData) {
    const response = await axios.put(`${API}/admin/requests/vehicles/${requestId}`, updateData, getAuthHeaders());
    return response.data;
  },

  async approveVehicleRequest(requestId, approvalData) {
    const response = await axios.put(`${API}/admin/requests/vehicles/${requestId}/approve`, approvalData, getAuthHeaders());
    return response.data;
  },

  async rejectVehicleRequest(requestId, reason) {
    const response = await axios.put(`${API}/admin/requests/vehicles/${requestId}/reject`, { reason }, getAuthHeaders());
    return response.data;
  },

  // Advertisement Requests
  async getAdvertisementRequests() {
    const response = await axios.get(`${API}/admin/requests/advertisements`, getAuthHeaders());
    return response.data;
  },

  async updateAdvertisementRequest(requestId, updateData) {
    const response = await axios.put(`${API}/admin/requests/advertisements/${requestId}`, updateData, getAuthHeaders());
    return response.data;
  },

  async approveAdvertisementRequest(requestId, approvalData) {
    const response = await axios.put(`${API}/admin/requests/advertisements/${requestId}/approve`, approvalData, getAuthHeaders());
    return response.data;
  },

  async rejectAdvertisementRequest(requestId, reason) {
    const response = await axios.put(`${API}/admin/requests/advertisements/${requestId}/reject`, { reason }, getAuthHeaders());
    return response.data;
  }
};

export default requestService;