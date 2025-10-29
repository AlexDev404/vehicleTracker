import axios from 'axios';
import { API } from '../utils/config';
import websocketManager from '../utils/websocketManager';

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
 * Vehicle Tracker API Service
 * Handles all API calls for the main dashboard
 */
export const vehicleTrackerService = {
  // Vehicle Management
  async getPublicVehicles() {
    const response = await axios.get(`${API}/vehicles/public`);
    return response.data;
  },

  async getUserVehicles() {
    const response = await axios.get(`${API}/vehicles`, getAuthHeaders());
    return response.data;
  },

  async getSharedVehicles() {
    // const response = await axios.get(`${API}/vehicles/shared-with-me`, getAuthHeaders());
    // New endpoint (complete data with GPS)
    const response = await axios.get(`${API}/vehicles/shared-vehicles`);
    return response.data;
  },

  // Bus Routes
  async getBusRoutes() {
    const response = await axios.get(`${API}/bus-routes`);
    return response.data;
  },

  // Subscriptions
  async getSubscriptions() {
    const response = await axios.get(`${API}/subscriptions`, getAuthHeaders());
    return response.data;
  },

  async getRouteSubscriptions() {
    const response = await axios.get(`${API}/subscriptions`, getAuthHeaders());
    return response.data;
  },

  // Enhanced Subscriptions
  async getEnhancedSubscriptions() {
    const response = await axios.get(`${API}/enhanced-subscriptions`, getAuthHeaders());
    return response.data;
  },

  // Towns data for route information
  async getTowns() {
    const response = await axios.get(`${API}/public/towns?is_active=true`);
    return response.data;
  },

  // Advertisements
  async getActiveAds() {
    const response = await axios.get(`${API}/advertisements/active`, getAuthHeaders());
    return response.data;
  },

  async getUserAds() {
    const response = await axios.get(`${API}/advertisements/my-ads`, getAuthHeaders());
    return response.data;
  },

  async viewAd(adId) {
    const response = await axios.post(`${API}/advertisements/${adId}/view`, {}, getAuthHeaders());
    return response.data;
  },

  async clickAd(adId, adType = 'unknown') {
    const response = await axios.post(`${API}/advertisements/${adId}/click`, 
      { ad_type: adType }, 
      getAuthHeaders()
    );
    return response.data;
  },

  // Location Updates
  async getVehicleLocation(vehicleId) {
    const response = await axios.get(`${API}/locations/vehicle/${vehicleId}`, getAuthHeaders());
    return response.data;
  },

  // WebSocket connection
  // createWebSocketConnection(userId) {
  //   const wsUrl = `${API.replace('http', 'ws').replace('/api', '')}/ws/${userId}`;
  //   return new WebSocket(wsUrl);
  // }

  createWebSocketConnection(userId) {
    const wsUrl = `wss://rideya.bz/api/ws`;
    const connectionId = `user_${userId}`;
    
    console.log('🔌 Creating WebSocket connection via manager:', connectionId);
    
    return websocketManager.connect(connectionId, wsUrl, userId, {
      autoReconnect: true,
      heartbeat: true
    });
  },

  // Helper methods for WebSocket management
  subscribeToWebSocketEvents(userId, eventType, callback) {
    const connectionId = `user_${userId}`;
    return websocketManager.subscribe(connectionId, eventType, callback);
  },

  unsubscribeFromWebSocketEvents(userId, eventType) {
    const connectionId = `user_${userId}`;
    return websocketManager.unsubscribe(connectionId, eventType);
  },

  disconnectWebSocket(userId) {
    const connectionId = `user_${userId}`;
    return websocketManager.disconnect(connectionId);
  },

  getWebSocketStatus(userId) {
    const connectionId = `user_${userId}`;
    return websocketManager.getConnectionStatus(connectionId);
  }

};



export default vehicleTrackerService;