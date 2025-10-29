import React, { useState, useEffect } from 'react';

/**
 * Dashboard Navigation Component
 * Tab-based navigation for the vehicle tracker dashboard
 * Mobile-first responsive design with horizontal scrolling
 * Supports customizable tab visibility based on user settings
 */
const DashboardNavigation = ({ activeTab, setActiveTab, userVehicles = [], sharedVehicles = [], currentUser = null }) => {
  const [enabledTabs, setEnabledTabs] = useState({
    map: true,
    'enhanced-subs': true,
    'van-eta': true,
    vehicles: false,
    shared: false,
    buses: false,
    subscriptions: false,
    ads: false,
    'bus-schedules': false
  });

  // Load tab settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem('userTabSettings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setEnabledTabs(parsed);
      } catch (error) {
        console.error('Error loading tab settings:', error);
      }
    }
  }, []);

  // Listen for settings updates from other components
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'userTabSettings' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setEnabledTabs(parsed);
        } catch (error) {
          console.error('Error parsing updated tab settings:', error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Also listen for direct updates from the settings modal
    const handleCustomEvent = (e) => {
      setEnabledTabs(e.detail);
    };
    
    window.addEventListener('tabSettingsUpdated', handleCustomEvent);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('tabSettingsUpdated', handleCustomEvent);
    };
  }, []);

  const allTabs = [
    { id: 'map', label: 'Map', icon: '🗺️', shortLabel: 'Map' },
    { id: 'van-eta', label: 'Van Arrivals', icon: '🚐', shortLabel: 'Vans' },
    { id: 'vehicles', label: 'My Vehicles', icon: '🚗', shortLabel: 'Mine', count: userVehicles.length },
    { id: 'shared', label: 'Shared', icon: '🤝', shortLabel: 'Shared', count: sharedVehicles.length },
    { id: 'buses', label: 'Buses', icon: '🚌', shortLabel: 'Buses' },
    // { id: 'subscriptions', label: 'Routes', icon: '📍', shortLabel: 'Routes' },
    { id: 'enhanced-subs', label: 'Smart Notifications', icon: '🔔', shortLabel: 'Notifications' },
    { id: 'ads', label: 'Advertise', icon: '📢', shortLabel: 'Ads' },
    // Bus Schedules tab - only for bus owners
    ...(currentUser?.is_bus_owner ? [{ id: 'bus-schedules', label: 'Bus Schedules', icon: '📋', shortLabel: 'Schedules' }] : [])
  ];

  // Filter tabs based on user settings and bus owner status
  const visibleTabs = allTabs.filter(tab => {
    // Always show bus-schedules for bus owners, even if not in settings
    if (tab.id === 'bus-schedules' && currentUser?.is_bus_owner) {
      return true;
    }
    return enabledTabs[tab.id];
  });

  // If current active tab is disabled, switch to map
  useEffect(() => {
    // Don't redirect if it's the bus-schedules tab and user is a bus owner
    if (activeTab === 'bus-schedules' && currentUser?.is_bus_owner) {
      return;
    }
    
    if (!enabledTabs[activeTab]) {
      setActiveTab('map');
    }
  }, [enabledTabs, activeTab, setActiveTab, currentUser]);

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto">
        {/* Mobile Horizontal Scroll */}
        <div className="flex overflow-x-auto scrollbar-hide px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1 sm:space-x-4 md:space-x-8 min-w-max">
            {visibleTabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center py-4 px-3 sm:px-4 md:px-1 border-b-2 font-medium text-xs sm:text-sm transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="text-base sm:text-lg mr-1 sm:mr-2">{tab.icon}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {tab.count !== undefined && (
                  <span className="ml-1 sm:ml-2 bg-gray-100 text-gray-600 py-0.5 px-1.5 sm:px-2 rounded-full text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
            
            {/* Settings Hint for New Users */}
            {visibleTabs.length === 2 && (
              <div className="flex items-center py-4 px-3 text-xs text-gray-400">
                <span className="mr-2">⚙️</span>
                <span className="hidden sm:inline">Customize in Settings</span>
                <span className="sm:hidden">Customize in Settings</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default DashboardNavigation;