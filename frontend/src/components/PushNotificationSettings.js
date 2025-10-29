// src/components/PushNotificationSettings.js

import React, { useState, useEffect } from 'react';

const PushNotificationSettings = ({
  pushNotificationStatus,
  subscribeToPushNotifications,
  unsubscribeFromPushNotifications,
  sendTestPushNotification,
  currentUserId
}) => {
  const [loading, setLoading] = useState(false);
  const [simulationState, setSimulationState] = useState({
    isRunning: false,
    step: 0,
    userLocation: null,
    busLocations: [],
    feedbackModalOpen: false
  });

  // Collapsible state with localStorage persistence for entire section
  const [sectionCollapsed, setSectionCollapsed] = useState(() => {
    const saved = localStorage.getItem('backgroundNotificationsCollapsed');
    return saved !== null ? JSON.parse(saved) : false; // Default to expanded
  });

  // Save collapsed state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('backgroundNotificationsCollapsed', JSON.stringify(sectionCollapsed));
  }, [sectionCollapsed]);

  const toggleSectionCollapsed = () => {
    setSectionCollapsed(prev => !prev);
  };

  const handleSubscribe = async () => {
    setLoading(true);
    await subscribeToPushNotifications();
    setLoading(false);
  };

  const handleUnsubscribe = async () => {
    setLoading(true);
    await unsubscribeFromPushNotifications();
    setLoading(false);
  };

  const handleTestNotification = async () => {
    setLoading(true);
    await sendTestPushNotification();
    setLoading(false);
  };

  // Bus simulation constants
  const VEHICLE_ID = `test-vehicle-${currentUserId}`;
  const GPS_DEVICE_ID = `GPS-TEST-${currentUserId}`;
  const API_ENDPOINT = "https://rideya.bz/api/locations/update";
  
  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  // Generate bus approach coordinates
  const generateBusApproach = (userLat, userLng) => {
    const approaches = [];
    const startDistance = 2; // Start 2 miles away
    const steps = 6; // 6 steps over 3 seconds (500ms intervals)
    
    // Generate coordinates approaching from the north
    for (let i = 0; i < steps; i++) {
      const progress = i / (steps - 1); // 0 to 1
      const distance = startDistance * (1 - progress * 0.6); // End at 0.8 miles (within 1 mile)
      const latOffset = distance / 69; // Rough conversion: 1 degree lat ≈ 69 miles
      
      approaches.push({
        latitude: userLat + latOffset,
        longitude: userLng,
        speed: 25 + Math.random() * 10, // 25-35 mph
        heading: 180, // Heading south toward user
        distance: distance
      });
    }
    
    return approaches;
  };

  // Send location update to API
  const sendLocationUpdate = async (location) => {
    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          vehicle_id: VEHICLE_ID,
          gps_device_id: GPS_DEVICE_ID,
          latitude: location.latitude,
          longitude: location.longitude,
          speed: location.speed,
          heading: location.heading
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('📍 Location update sent:', result);
      return true;
    } catch (error) {
      console.error('❌ Failed to send location update:', error);
      return false;
    }
  };

  // Get user's current location
  const getUserLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        }
      );
    });
  };

  // Run the bus simulation
  const runBusSimulation = async () => {
    if (!currentUserId) {
      alert('❌ Error: User not authenticated. Please log in to run the simulation.');
      return;
    }
    try {
      setSimulationState(prev => ({ ...prev, isRunning: true, step: 1 }));
      
      // Step 1: Get user location
      console.log('📍 Getting user location...');
      let userLocation;
      try {
        userLocation = await getUserLocation();
        console.log('📍 User location:', userLocation);
      } catch (error) {
        // Fallback to a default location (Belize City area)
        console.warn('⚠️ Could not get user location, using default:', error);
        userLocation = { lat: 17.5059, lng: -88.1966 };
      }
      
      setSimulationState(prev => ({ 
        ...prev, 
        userLocation, 
        step: 2 
      }));

      // Step 2: Generate bus approach path
      console.log('🚌 Generating bus approach path...');
      const busApproach = generateBusApproach(userLocation.lat, userLocation.lng);
      
      setSimulationState(prev => ({ 
        ...prev, 
        busLocations: busApproach,
        step: 3 
      }));

      // Step 3: Show instruction to turn off screen
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      alert('📱 SIMULATION READY!\n\n' +
            '🔔 Turn off your device screen NOW to test background notifications.\n\n' +
            '⏱️ The bus will approach your location over the next 3 seconds.\n\n' +
            '📳 You should receive a notification even with your screen off.\n\n' +
            'Tap OK to start the simulation...');

      setSimulationState(prev => ({ ...prev, step: 4 }));

      // Step 4: Send bus location updates
      console.log('🚌 Starting bus approach simulation...');
      
      for (let i = 0; i < busApproach.length; i++) {
        const location = busApproach[i];
        console.log(`📍 Bus update ${i + 1}/${busApproach.length}:`, {
          distance: location.distance.toFixed(2) + ' miles',
          coordinates: `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`,
          speed: location.speed.toFixed(1) + ' mph'
        });
        
        await sendLocationUpdate(location);
        
        // Wait 500ms between updates
        if (i < busApproach.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      // Step 5: Wait a moment, then ask for feedback
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setSimulationState(prev => ({ 
        ...prev, 
        step: 5,
        feedbackModalOpen: true,
        isRunning: false 
      }));

    } catch (error) {
      console.error('❌ Simulation failed:', error);
      alert('❌ Simulation failed: ' + error.message);
      setSimulationState(prev => ({ 
        ...prev, 
        isRunning: false, 
        step: 0 
      }));
    }
  };

  // Handle user feedback
  const handleFeedback = (receivedNotification) => {
    setSimulationState(prev => ({ 
      ...prev, 
      feedbackModalOpen: false, 
      step: 0 
    }));

    if (receivedNotification) {
      alert('✅ SUCCESS!\n\n' +
            '🎉 Background notifications are working on your device!\n\n' +
            '📱 You should now receive bus alerts even when the app is closed.');
    } else {
      alert('❌ NOTIFICATIONS NOT WORKING\n\n' +
            '📱 Background notifications are not working on this device.\n\n' +
            'This could be due to:\n' +
            '• Browser settings blocking notifications\n' +
            '• Device power saving mode\n' +
            '• Notification permissions not granted\n' +
            '• Browser not supporting background push\n\n' +
            'Try checking your browser and device notification settings.');
    }
  };

  const getStatusColor = () => {
    if (!pushNotificationStatus.supported) return 'text-red-500';
    if (pushNotificationStatus.subscribed) return 'text-green-500';
    if (pushNotificationStatus.permission === 'denied') return 'text-red-500';
    return 'text-yellow-500';
  };

  const getStatusText = () => {
    if (!pushNotificationStatus.supported) return 'Not Supported';
    if (pushNotificationStatus.subscribed) return 'Enabled';
    if (pushNotificationStatus.permission === 'denied') return 'Blocked';
    if (pushNotificationStatus.permission === 'granted') return 'Ready to Enable';
    return 'Not Enabled';
  };

  if (!pushNotificationStatus.supported) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <span className="text-red-400 text-xl">❌</span>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-red-800">
              Push Notifications Not Supported
            </h3>
            <p className="mt-1 text-xs text-red-700">
              Your device or browser doesn't support background push notifications.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
      {/* Collapsible Header */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors rounded-t-lg"
        onClick={toggleSectionCollapsed}
      >
        <div className="flex items-center">
          <h3 className="text-sm font-medium text-gray-900">
            Background Notifications
          </h3>
          <span className={`ml-2 text-xs font-medium ${getStatusColor()}`}>
            {getStatusText()}
          </span>
          {simulationState.isRunning && (
            <div className="ml-2 flex items-center">
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-purple-600"></div>
              <span className="ml-1 text-xs text-purple-600">Simulating...</span>
            </div>
          )}
        </div>
        
        <button
          className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
          title={sectionCollapsed ? "Expand notifications section" : "Collapse notifications section"}
        >
          <span className={`transform transition-transform duration-200 inline-block ${sectionCollapsed ? 'rotate-180' : ''}`}>
            ▼
          </span>
        </button>
      </div>

      {/* Collapsible Content */}
      {!sectionCollapsed && (
        <div className="px-4 pb-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="mt-1 text-xs text-gray-600">
                Ensure you are signed in on your browser to receive bus alerts even when the app is closed or in the background.
              </p>

              {pushNotificationStatus.permission === 'denied' && (
                <p className="mt-2 text-xs text-red-600">
                  ⚠️ Notifications are blocked. Enable them in your browser settings.
                </p>
              )}
            </div>

            <div className="ml-4 flex flex-col space-y-2">
              {!pushNotificationStatus.subscribed ? (
                <button
                  onClick={handleSubscribe}
                  disabled={loading || pushNotificationStatus.permission === 'denied'}
                  className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? '⏳' : '🔔'} Enable
                </button>
              ) : (
                <button
                  onClick={handleUnsubscribe}
                  disabled={loading}
                  className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? '⏳' : '🔕'} Disable
                </button>
              )}

              {pushNotificationStatus.subscribed && (
                <>
                  {/* <button
                    onClick={handleTestNotification}
                    disabled={loading || simulationState.isRunning}
                    className="px-3 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700 disabled:opacity-50"
                  >
                    {loading ? '⏳' : '🧪'} Test
                  </button> */}
                  
                  <button
                    onClick={runBusSimulation}
                    disabled={loading || simulationState.isRunning}
                    className="px-3 py-1 text-xs font-medium text-white bg-purple-600 rounded hover:bg-purple-700 disabled:opacity-50"
                  >
                    {simulationState.isRunning ? '⏳' : '🚌'} Bus Test
                  </button>
                </>
              )}
            </div>
          </div>

          {pushNotificationStatus.subscribed && (
            <div className="mt-3 p-2 bg-green-50 rounded border border-green-200">
              <p className="text-xs text-green-700">
                ✅ You're all set! Bus notifications will appear even when the app is closed.
              </p>
            </div>
          )}

          {!pushNotificationStatus.subscribed && pushNotificationStatus.permission !== 'denied' && (
            <div className="mt-3 p-2 bg-blue-50 rounded border border-blue-200">
              <p className="text-xs text-blue-700">
                💡 Enable background notifications to never miss your bus!
              </p>
            </div>
          )}

          {/* Bus Simulation Status */}
          {simulationState.isRunning && (
            <div className="mt-3 p-3 bg-purple-50 rounded border border-purple-200">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-medium text-purple-800">🚌 Bus Simulation Running</h4>
                  <p className="text-xs text-purple-700 mt-1">
                    {simulationState.step === 1 && "📍 Getting your location..."}
                    {simulationState.step === 2 && "🗺️ Generating bus approach path..."}
                    {simulationState.step === 3 && "⚠️ Turn off your screen and wait for notification!"}
                    {simulationState.step === 4 && "🚌 Bus approaching your location..."}
                    {simulationState.step === 5 && "⏳ Waiting for your feedback..."}
                  </p>
                </div>
                <div className="text-purple-600">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600"></div>
                </div>
              </div>
              
              {simulationState.step === 4 && simulationState.busLocations.length > 0 && (
                <div className="mt-2 text-xs text-purple-600">
                  <p>Bus locations being sent: {simulationState.busLocations.length} updates</p>
                  {simulationState.userLocation && (
                    <p>Your location: {simulationState.userLocation.lat.toFixed(4)}, {simulationState.userLocation.lng.toFixed(4)}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Feedback Modal */}
      {simulationState.feedbackModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              🚌 Bus Simulation Complete
            </h3>
            
            <p className="text-sm text-gray-700 mb-6">
              The bus simulation has finished. A bus approached within 1 mile of your location over the past 3 seconds.
            </p>
            
            <div className="border-l-4 border-blue-500 bg-blue-50 p-3 mb-6">
              <p className="text-sm text-blue-800 font-medium">
                📱 Did you receive a push notification on your device (even with the screen off)?
              </p>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => handleFeedback(true)}
                className="flex-1 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded hover:bg-green-700"
              >
                ✅ Yes, I got it!
              </button>
              
              <button
                onClick={() => handleFeedback(false)}
                className="flex-1 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded hover:bg-red-700"
              >
                ❌ No notification
              </button>
            </div>
            
            <p className="text-xs text-gray-500 mt-3 text-center">
              This test helps determine if background notifications work on your device
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PushNotificationSettings;