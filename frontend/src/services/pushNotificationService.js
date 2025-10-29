// src/services/pushNotificationService.js - CORRECTED VERSION

class PushNotificationService {
  constructor() {
    this.vapidPublicKey = null;
    this.subscription = null;
    // Remove the isSupported property - only use the method
  }

  async getVapidPublicKey() {
  if (this.vapidPublicKey) {
    return this.vapidPublicKey;
  }

  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    
    // Simple debug that shows on mobile
    console.log('🔍 Token debug:', {
      exists: !!token,
      length: token ? token.length : 0,
      type: typeof token,
      preview: token ? token.substring(0, 20) + '...' : 'null'
    });
    
    // Show alert on mobile for easy debugging
    if (!token) {
      alert('❌ No token found in localStorage');
    } else {
      alert(`✅ Token found: ${token.length} characters`);
    }
    
    const headers = {
      'Content-Type': 'application/json'
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    const response = await fetch(`https://rideya.bz/api/push/vapid-public-key`, {
      headers: headers
    });

    if (response.ok) {
      const data = await response.json();
      this.vapidPublicKey = data.public_key;
      console.log('🔑 VAPID public key retrieved successfully');
      return this.vapidPublicKey;
    } else {
      throw new Error('Failed to get VAPID public key');
    }
  } catch (error) {
    console.error('❌ Error getting VAPID public key:', error);
    return null;
  }
}

debugTokenIssue() {
  console.log('🔍 === TOKEN DEBUG ===');
  
  // Check localStorage and sessionStorage
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  console.log('🔍 localStorage token exists:', !!token);
  console.log('🔍 localStorage token type:', typeof token);
  console.log('🔍 localStorage token length:', token ? token.length : 0);
  console.log('🔍 localStorage token preview:', token ? `${token.substring(0, 20)}...${token.substring(token.length - 10)}` : 'null');
  
  // Check sessionStorage as backup
  const sessionToken = sessionStorage.getItem('token');
  console.log('🔍 sessionStorage token exists:', !!sessionToken);
  console.log('🔍 sessionStorage token type:', typeof sessionToken);
  console.log('🔍 sessionStorage token preview:', sessionToken ? `${sessionToken.substring(0, 20)}...${sessionToken.substring(sessionToken.length - 10)}` : 'null');
  
  // Check if token is stored under different key
  console.log('🔍 All localStorage keys:', Object.keys(localStorage));
  console.log('🔍 All sessionStorage keys:', Object.keys(sessionStorage));
  
  // Check for any key containing 'token' or 'auth'
  const allLocalKeys = Object.keys(localStorage);
  const tokenKeys = allLocalKeys.filter(key => 
    key.toLowerCase().includes('token') || 
    key.toLowerCase().includes('auth') || 
    key.toLowerCase().includes('jwt')
  );
  console.log('🔍 Token-related localStorage keys:', tokenKeys);
  
  const allSessionKeys = Object.keys(sessionStorage);
  const sessionTokenKeys = allSessionKeys.filter(key => 
    key.toLowerCase().includes('token') || 
    key.toLowerCase().includes('auth') || 
    key.toLowerCase().includes('jwt')
  );
  console.log('🔍 Token-related sessionStorage keys:', sessionTokenKeys);
  
  // Check each token-related key
  tokenKeys.forEach(key => {
    const value = localStorage.getItem(key);
    console.log(`🔍 localStorage['${key}']:`, value?.substring(0, 50) + '...' || 'null');
  });
  
  sessionTokenKeys.forEach(key => {
    const value = sessionStorage.getItem(key);
    console.log(`🔍 sessionStorage['${key}']:`, value?.substring(0, 50) + '...' || 'null');
  });
  
  // Test a simple authenticated request to verify token works
  this.testTokenWithKnownEndpoint();
}
  
/**
 * Test token with a known working endpoint
 */
async testTokenWithKnownEndpoint() {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  console.log('🧪 Testing token with vehicles endpoint...');
  
  try {
    const response = await fetch('https://rideya.bz/api/vehicles', {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('🧪 Vehicles endpoint status:', response.status);
    console.log('🧪 Vehicles endpoint ok:', response.ok);
    
    if (response.ok) {
      console.log('✅ Token works for other endpoints');
    } else {
      console.log('❌ Token doesn\'t work for other endpoints either');
    }
  } catch (error) {
    console.error('🧪 Error testing token:', error);
  }
}

// Update your getVapidPublicKey method with better token debugging
async getVapidPublicKey() {
  if (this.vapidPublicKey) {
    return this.vapidPublicKey;
  }

  try {
    // Debug token issue first
    this.debugTokenIssue();
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    console.log('🔑 Getting VAPID key with token:', !!token);
    
    const headers = {
      'Content-Type': 'application/json'
    };
    
    // Only add Authorization header if token exists
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      console.log('🔑 Added Authorization header');
    } else {
      console.log('⚠️ No token found - making request without Authorization header');
    }
    
    console.log('🔑 Headers being sent:', Object.keys(headers));
    
    const response = await fetch(`https://rideya.bz/api/push/vapid-public-key`, {
      headers: headers
    });

    console.log('🔑 VAPID response status:', response.status);

    if (response.ok) {
      const data = await response.json();
      this.vapidPublicKey = data.public_key;
      console.log('🔑 VAPID public key retrieved successfully');
      return this.vapidPublicKey;
    } else {
      const errorText = await response.text();
      console.error('🔑 VAPID error:', errorText);
      throw new Error(`Failed to get VAPID public key: ${response.status}`);
    }
  } catch (error) {
    console.error('❌ Error getting VAPID public key:', error);
    return null;
  }
}

/**
 * Test different request methods to isolate the auth issue
 */
async debugRequests() {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  console.log('🔍 Starting comprehensive auth debug...');
  console.log('🔍 Token exists:', !!token);
  
  // Test 1: GET vapid-public-key (we know this works)
  try {
    console.log('\n🧪 Test 1: GET VAPID public key');
    const getResponse = await fetch(`https://rideya.bz/api/push/vapid-public-key`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    console.log('✅ GET VAPID Status:', getResponse.status);
    if (getResponse.ok) {
      const data = await getResponse.json();
      console.log('✅ GET VAPID Success - Key length:', data.public_key?.length);
    }
  } catch (error) {
    console.error('❌ GET VAPID Error:', error);
  }

  // Test 2: GET subscription status (similar to VAPID but different endpoint)
  try {
    console.log('\n🧪 Test 2: GET subscription status');
    const statusResponse = await fetch(`https://rideya.bz/api/push/subscription/status`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    console.log('✅ GET Status Response:', statusResponse.status);
    if (statusResponse.ok) {
      const data = await statusResponse.json();
      console.log('✅ GET Status Success:', data);
    } else {
      const errorText = await statusResponse.text();
      console.log('❌ GET Status Error:', errorText);
    }
  } catch (error) {
    console.error('❌ GET Status Network Error:', error);
  }

  // Test 3: POST test notification (simpler POST than subscribe)
  try {
    console.log('\n🧪 Test 3: POST test notification');
    const testResponse = await fetch(`https://rideya.bz/api/push/test`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        title: 'Debug Test',
        body: 'Testing auth for POST requests'
      })
    });
    console.log('✅ POST Test Status:', testResponse.status);
    if (testResponse.ok) {
      const data = await testResponse.json();
      console.log('✅ POST Test Success:', data);
    } else {
      const errorText = await errorResponse.text();
      console.log('❌ POST Test Error:', errorText);
    }
  } catch (error) {
    console.error('❌ POST Test Network Error:', error);
  }

  // Test 4: Inspect headers being sent
  console.log('\n🧪 Test 4: Header inspection');
  console.log('🔍 Authorization header would be:', `Bearer ${token?.substring(0, 20)}...`);
  console.log('🔍 Content-Type header:', 'application/json');
}

async debugAuth() {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  console.log('🔍 Debug - Token exists:', !!token);
  console.log('🔍 Debug - Token length:', token ? token.length : 0);
  console.log('🔍 Debug - Token preview:', token ? token.substring(0, 20) + '...' : 'null');
  
  try {
    // Test VAPID endpoint
    const response = await fetch(`https://rideya.bz/api/push/vapid-public-key`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('🔍 Debug - VAPID response status:', response.status);
    console.log('🔍 Debug - VAPID response ok:', response.ok);
    
    if (response.ok) {
      const data = await response.json();
      console.log('🔍 Debug - VAPID key received:', !!data.public_key);
      return { success: true, data };
    } else {
      const errorText = await response.text();
      console.log('🔍 Debug - VAPID error:', errorText);
      return { success: false, error: errorText, status: response.status };
    }
  } catch (error) {
    console.log('🔍 Debug - VAPID network error:', error);
    return { success: false, error: error.message };
  }
}

  /**
   * Check if push notifications are supported
   */
  isSupported() {
    return 'serviceWorker' in navigator && 'PushManager' in window;
  }

  /**
   * Get VAPID public key from backend
   */
  async getVapidPublicKey() {
    if (this.vapidPublicKey) {
      return this.vapidPublicKey;
    }

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await fetch(`https://rideya.bz/api/push/vapid-public-key`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        this.vapidPublicKey = data.public_key;
        console.log('🔑 VAPID public key retrieved');
        return this.vapidPublicKey;
      } else {
        throw new Error('Failed to get VAPID public key');
      }
    } catch (error) {
      console.error('❌ Error getting VAPID public key:', error);
      return null;
    }
  }

  /**
   * Request notification permission
   */
  async requestPermission() {
    if (!this.isSupported()) {
      console.log('❌ Push notifications not supported');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      console.log('🔔 Notification permission:', permission);
      return permission === 'granted';
    } catch (error) {
      console.error('❌ Error requesting notification permission:', error);
      return false;
    }
  }

  // New debug version of sendSubscriptionToBackend
async sendSubscriptionToBackendDebug(subscription) {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    console.log('\n📤 === SENDING SUBSCRIPTION TO BACKEND ===');
    console.log('📤 Token exists:', !!token);
    console.log('📤 Token type:', typeof token);
    console.log('📤 Token preview:', token ? `${token.substring(0, 10)}...${token.substring(token.length - 10)}` : 'null');

    const payload = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')),
        auth: this.arrayBufferToBase64(subscription.getKey('auth'))
      }
    };

    console.log('📤 Payload keys present:', Object.keys(payload));
    console.log('📤 Endpoint domain:', new URL(subscription.endpoint).hostname);
    console.log('📤 p256dh key length:', payload.keys.p256dh.length);
    console.log('📤 auth key length:', payload.keys.auth.length);

    console.log('📤 Making POST request to:', 'https://rideya.bz/api/push/subscribe');
    
    const response = await fetch(`https://rideya.bz/api/push/subscribe`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    console.log('📤 Response received');
    console.log('📤 Status:', response.status);
    console.log('📤 Status text:', response.statusText);
    console.log('📤 OK:', response.ok);
    console.log('📤 Headers:', [...response.headers.entries()]);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('📤 Error response body:', errorText);
      
      // Check if it's specifically an auth error
      if (response.status === 401) {
        console.error('📤 🔴 AUTHENTICATION FAILED!');
        console.error('📤 This means the token is invalid or expired for POST requests');
        console.error('📤 But GET requests work, so this might be a CORS or method-specific issue');
      }
      
      throw new Error(`Backend error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    console.log('📤 ✅ SUCCESS! Response:', result);
    return true;

  } catch (error) {
    console.error('📤 ❌ Network or parsing error:', error);
    return false;
  }
}

  /**
   * Subscribe to push notifications
   */
  async subscribe() {
  console.log('📱 Starting push notification subscription...');
  
  if (!this.isSupported()) {
    console.log('❌ Push notifications not supported');
    return false;
  }

  try {
    // Run comprehensive debug first
    await this.debugRequests();

    // Get service worker registration
    const registration = await navigator.serviceWorker.ready;
    console.log('✅ Service Worker ready for push subscription');

    // Get VAPID public key
    const vapidPublicKey = await this.getVapidPublicKey();
    if (!vapidPublicKey) {
      throw new Error('Could not get VAPID public key');
    }

    // Convert VAPID key to Uint8Array
    const applicationServerKey = this.urlBase64ToUint8Array(vapidPublicKey);
    console.log('🔑 VAPID key converted to Uint8Array');

    // Subscribe to push notifications
    console.log('📱 Creating push subscription...');
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey
    });

    console.log('📱 Push subscription created successfully');
    console.log('📱 Subscription endpoint:', subscription.endpoint.substring(0, 50) + '...');

    // Send subscription to backend with detailed logging
    const success = await this.sendSubscriptionToBackendDebug(subscription);
    
    if (success) {
      this.subscription = subscription;
      console.log('✅ Successfully subscribed to push notifications');
      return true;
    } else {
      throw new Error('Failed to save subscription to backend');
    }

  } catch (error) {
    console.error('❌ Error subscribing to push notifications:', error);
    console.error('❌ Error stack:', error.stack);
    return false;
  }
}



  /**
   * Unsubscribe from push notifications
   */
  async unsubscribe() {
    try {
      if (this.subscription) {
        await this.subscription.unsubscribe();
        console.log('📱 Push subscription cancelled');
      }

      // Remove subscription from backend
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await fetch(`https://rideya.bz/api/push/unsubscribe`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        this.subscription = null;
        console.log('✅ Successfully unsubscribed from push notifications');
        return true;
      } else {
        throw new Error('Failed to remove subscription from backend');
      }

    } catch (error) {
      console.error('❌ Error unsubscribing from push notifications:', error);
      return false;
    }
  }

  /**
   * Check subscription status
   */
  async getSubscriptionStatus() {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await fetch(`https://rideya.bz/api/push/subscription/status`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        return data.subscribed;
      } else {
        return false;
      }
    } catch (error) {
      console.error('❌ Error checking subscription status:', error);
      return false;
    }
  }

  /**
   * Send test notification
   */
  async sendTestNotification() {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await fetch(`https://rideya.bz/api/push/test`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: '🧪 Test Background Notification',
          body: 'This test notification should appear even when the app is closed!'
        })
      });

      if (response.ok) {
        console.log('✅ Test notification sent');
        return true;
      } else {
        throw new Error('Failed to send test notification');
      }
    } catch (error) {
      console.error('❌ Error sending test notification:', error);
      return false;
    }
  }

  /**
   * Complete diagnostic check for push notifications
   */
  async runDiagnostic() {
    console.log('\n🔍 === PUSH NOTIFICATION DIAGNOSTIC ===');
    
    const results = {
      browserSupport: false,
      serviceWorkerReady: false,
      notificationPermission: 'default',
      currentSubscription: null,
      vapidKey: null,
      backendSubscribed: false,
      testNotificationSent: false
    };
    
    try {
      // 1. Check browser support
      results.browserSupport = this.isSupported();
      console.log('🔍 Browser support:', results.browserSupport);
      
      if (!results.browserSupport) {
        console.log('❌ Push notifications not supported in this browser');
        return results;
      }
      
      // 2. Check service worker
      try {
        const registration = await navigator.serviceWorker.ready;
        results.serviceWorkerReady = !!registration;
        console.log('🔍 Service worker ready:', results.serviceWorkerReady);
      } catch (error) {
        console.log('❌ Service worker not ready:', error.message);
      }
      
      // 3. Check notification permission
      results.notificationPermission = Notification.permission;
      console.log('🔍 Notification permission:', results.notificationPermission);
      
      // 4. Check current push subscription
      try {
        const registration = await navigator.serviceWorker.ready;
        results.currentSubscription = await registration.pushManager.getSubscription();
        console.log('🔍 Current push subscription exists:', !!results.currentSubscription);
        if (results.currentSubscription) {
          console.log('🔍 Subscription endpoint:', results.currentSubscription.endpoint.substring(0, 50) + '...');
        }
      } catch (error) {
        console.log('❌ Error checking push subscription:', error.message);
      }
      
      // 5. Check VAPID key
      try {
        results.vapidKey = await this.getVapidPublicKey();
        console.log('🔍 VAPID key retrieved:', !!results.vapidKey);
      } catch (error) {
        console.log('❌ Error getting VAPID key:', error.message);
      }
      
      // 6. Check backend subscription status
      try {
        results.backendSubscribed = await this.getSubscriptionStatus();
        console.log('🔍 Backend subscription status:', results.backendSubscribed);
      } catch (error) {
        console.log('❌ Error checking backend subscription:', error.message);
      }
      
      // 7. Send test notification if everything looks good
      if (results.notificationPermission === 'granted' && results.backendSubscribed) {
        try {
          results.testNotificationSent = await this.sendTestNotification();
          console.log('🔍 Test notification sent:', results.testNotificationSent);
        } catch (error) {
          console.log('❌ Error sending test notification:', error.message);
        }
      } else {
        console.log('⚠️ Skipping test notification - permission not granted or not subscribed');
      }
      
      // Summary
      console.log('\n📊 === DIAGNOSTIC SUMMARY ===');
      console.log('Browser Support:', results.browserSupport ? '✅' : '❌');
      console.log('Service Worker:', results.serviceWorkerReady ? '✅' : '❌');
      console.log('Permission:', results.notificationPermission === 'granted' ? '✅' : '❌');
      console.log('Push Subscription:', results.currentSubscription ? '✅' : '❌');
      console.log('VAPID Key:', results.vapidKey ? '✅' : '❌');
      console.log('Backend Subscribed:', results.backendSubscribed ? '✅' : '❌');
      console.log('Test Notification:', results.testNotificationSent ? '✅' : '❌');
      
      // Recommendations
      console.log('\n💡 === RECOMMENDATIONS ===');
      
      if (results.notificationPermission !== 'granted') {
        console.log('⚠️ Please grant notification permission in your browser settings');
      }
      
      if (!results.currentSubscription) {
        console.log('⚠️ No push subscription found - try subscribing again');
      }
      
      if (!results.backendSubscribed) {
        console.log('⚠️ Backend doesn\'t think you\'re subscribed - try resubscribing');
      }
      
      if (results.notificationPermission === 'granted' && results.backendSubscribed && !results.testNotificationSent) {
        console.log('⚠️ Everything looks good but test notification failed - check server logs');
      }
      
      return results;
      
    } catch (error) {
      console.error('❌ Diagnostic failed:', error);
      return results;
    }
  }

  /**
   * Send subscription to backend
   */
  async sendSubscriptionToBackend(subscription) {
  try {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    console.log('📤 Sending subscription to backend...');
    console.log('📤 Token exists:', !!token);
    
    const response = await fetch(`https://rideya.bz/api/push/subscribe`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        endpoint: subscription.endpoint,
        keys: {
          p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')),
          auth: this.arrayBufferToBase64(subscription.getKey('auth'))
        }
      })
    });

    console.log('📤 Subscription response status:', response.status);
    console.log('📤 Subscription response ok:', response.ok);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('📤 Subscription error response:', errorText);
      throw new Error(`Backend error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();
    console.log('📤 Subscription success:', result);
    return true;

  } catch (error) {
    console.error('❌ Error sending subscription to backend:', error);
    return false;
  }
}

  /**
   * Convert URL-safe base64 to Uint8Array
   */
  urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  /**
   * Convert ArrayBuffer to base64
   */
  arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }
}

// Export singleton instance
export const pushNotificationService = new PushNotificationService();