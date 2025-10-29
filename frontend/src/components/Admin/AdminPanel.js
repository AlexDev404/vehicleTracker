import React, { useState } from 'react';
import AdminDashboard from './AdminDashboard';
import UserManagement from './UserManagement';
import VehicleManagement from './VehicleManagement';
import RequestManagement from './RequestManagement';
import AdvertisementManagement from './AdvertisementManagement';
import RouteSubscriptionManagement from './RouteSubscriptionManagement';
import VehicleShareManagement from './VehicleShareManagement';
import LocationUpdateManagement from './LocationUpdateManagement';
import EmailLogs from './EmailLogs';
import SocialLoginConfig from './SocialLoginConfig';
import TownManagement from './TownManagement';
import RoutePointsView from './RoutePointsView';
import RouteDefinitionManagement from './RouteDefinitionManagement';
import VanRouteManagement from './VanRouteManagement';
import GlobalSettings from './GlobalSettings';

/**
 * Comprehensive Admin Panel
 * Central hub for all administrative functions with tabbed interface
 */
const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [showGlobalSettings, setShowGlobalSettings] = useState(false);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'users', label: 'Users', icon: '👥' },
    { id: 'vehicles', label: 'Vehicles', icon: '🚗' },
    { id: 'requests', label: 'Requests', icon: '📋' },
    { id: 'advertisements', label: 'Advertisements', icon: '📢' },
    { id: 'subscriptions', label: 'Subscriptions', icon: '🚌' },
    { id: 'vehicle-shares', label: 'Vehicle Shares', icon: '🤝' },
    { id: 'locations', label: 'Locations', icon: '📍' },
    { id: 'towns', label: 'Towns', icon: '🏘️' },
    { id: 'route-points', label: 'Route Points', icon: '📌' },
    { id: 'routes', label: 'Routes', icon: '🛣️' },
    { id: 'van-routes', label: 'Van Routes', icon: '🚐' },
    { id: 'social-login', label: 'Social Login', icon: '🔐' },
    { id: 'email-logs', label: 'Email Logs', icon: '📧' }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <AdminDashboard onNavigate={setActiveTab} />;
      case 'users':
        return <UserManagement />;
      case 'vehicles':
        return <VehicleManagement />;
      case 'requests':
        return <RequestManagement />;
      case 'advertisements':
        return <AdvertisementManagement />;
      case 'subscriptions':
        return <RouteSubscriptionManagement />;
      case 'vehicle-shares':
        return <VehicleShareManagement />;
      case 'locations':
        return <LocationUpdateManagement />;
      case 'towns':
        return <TownManagement />;
      case 'route-points':
        return <RoutePointsView />;
      case 'routes':
        return <RouteDefinitionManagement />;
      case 'van-routes':
        return <VanRouteManagement />;
      case 'social-login':
        return <SocialLoginConfig />;
      case 'email-logs':
        return <EmailLogs />;
      default:
        return <AdminDashboard onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
              <span className="ml-2 text-sm text-gray-500">Vehicle Tracking System</span>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowGlobalSettings(true)}
                className="flex items-center px-3 py-1 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
                title="Global Settings"
              >
                <span className="mr-1">⚙️</span>
                Settings
              </button>
              <div className="text-sm text-gray-600">
                Comprehensive Data Management
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderContent()}
      </div>

      {/* Global Settings Modal */}
      <GlobalSettings
        isOpen={showGlobalSettings}
        onClose={() => setShowGlobalSettings(false)}
      />
    </div>
  );
};

export default AdminPanel;