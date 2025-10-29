import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { NetworkStatusIndicator } from '../shared/OfflineBanner';
import logoImage from '../../assets/images/logo_trans.png'; 
import { usePWAInstall } from '../../hooks/usePWAInstall';

/**
 * Dashboard Header Component
 * Displays user info, network status, and action buttons
 * Mobile-first responsive design with gear menu dropdown
 */
const DashboardHeader = ({ onChangePassword, onContactUs, onShowTerms, onLogout, onShowSettings }) => {
  const { user } = useAuth();
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showGearMenu, setShowGearMenu] = useState(false);
  const gearMenuRef = useRef(null);

  // Add PWA install functionality
  const { canInstall, installApp, showInstallInstructions, isInstalled } = usePWAInstall();

  // Add debugging
useEffect(() => {
  // console.log('🔍 PWA Debug in Dashboard:', { 
  //   canInstall, 
  //   userAgent: navigator.userAgent,
  //   standalone: window.navigator.standalone,
  //   displayMode: window.matchMedia('(display-mode: standalone)').matches
  // });
}, [canInstall]);


// Add PWA install handler
const handleInstallClick = async () => {
  // console.log('📱 Install button clicked');
  const installed = await installApp();
  if (!installed) {
    showInstallInstructions();
  }
};

  // Close gear menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (gearMenuRef.current && !gearMenuRef.current.contains(event.target)) {
        setShowGearMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleGearMenuClick = (action) => {
    setShowGearMenu(false);
    action();
  };

  return (
    <header className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo/Title */}
          <div className="flex items-center">
            <div className="flex-shrink-0 flex items-center">
              {/* <span className="text-xl sm:text-2xl mr-2">🚗</span> */}
              <img 
                src={logoImage} 
                alt="Ride Ya Logo" 
                className="h-8 w-8 sm:h-10 sm:w-10 mr-2 object-contain"
              />
              <h1 className="text-lg sm:text-xl font-bold text-gray-900">
                <span className="hidden sm:inline">Ride Ya Tracker</span>
                <span className="sm:hidden">Ride Ya</span>
              </h1>
            </div>
          </div>

          {/* Desktop User Actions */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="flex flex-col text-right">
              <span className="text-gray-700 text-sm">Welcome, {user?.email}</span>
              <span className="text-xs text-gray-500">
                {user?.user_category?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Bus User'}
              </span>
            </div>
            <NetworkStatusIndicator />

            {/* Gear Icon Dropdown Menu */}
            <div className="relative" ref={gearMenuRef}>
              <button
                onClick={() => setShowGearMenu(!showGearMenu)}
                className="bg-gray-600 text-white p-2 rounded-md hover:bg-gray-700 transition-colors flex items-center justify-center"
                title="Settings & Options"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
              </button>

              {/* Dropdown Menu */}
              {showGearMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                  <div className="py-1">
                    <button
                      onClick={() => handleGearMenuClick(onShowSettings)}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                    >
                      <span className="mr-3">⚙️</span>
                      Settings
                    </button>
                    <button
                      onClick={() => handleGearMenuClick(onContactUs)}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                    >
                      <span className="mr-3">📧</span>
                      Contact Us
                    </button>
                    <button
                      onClick={() => handleGearMenuClick(onChangePassword)}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                    >
                      <span className="mr-3">🔒</span>
                      Change Password
                    </button>
                    <button
                      onClick={() => handleGearMenuClick(onShowTerms)}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center"
                    >
                      <span className="mr-3">📋</span>
                      Terms & Conditions
                    </button>
                    <div className="border-t border-gray-200"></div>
                    <button
                      onClick={() => handleGearMenuClick(onLogout)}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center"
                    >
                      <span className="mr-3">🚪</span>
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          

          {/* Mobile Menu Button */}
          {/* <div className="md:hidden"> */}

            {/* Mobile Menu Button and PWA Install */}
<div className="md:hidden flex items-center space-x-2">
  {/* PWA Install Button - Mobile Only */}
{canInstall && !isInstalled && (
  <button
    onClick={handleInstallClick}
    className="bg-blue-600 text-white p-2 rounded-md hover:bg-blue-700 transition-colors flex items-center justify-center"
    title="Install App"
  >
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
    </svg>
  </button>
)}

            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="text-gray-500 hover:text-gray-700 focus:outline-none focus:text-gray-700 transition-colors"
            >
              <span className="sr-only">Open main menu</span>
              {showMobileMenu ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {showMobileMenu && (
          <div className="md:hidden border-t border-gray-200 bg-white">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {/* User Info */}
              <div className="px-3 py-2 border-b border-gray-200">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <span className="text-2xl">👤</span>
                  </div>
                  <div className="ml-3">
                    <div className="text-sm font-medium text-gray-900">{user?.email}</div>
                    <div className="text-xs text-gray-500">
                      {user?.user_category?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Bus User'}
                    </div>
                  </div>
                </div>
                <div className="mt-2">
                  <NetworkStatusIndicator />
                </div>
              </div>

              {/* Mobile Action Buttons */}
              <div className="space-y-2 pt-2">

                {/* PWA Install Option in Mobile Menu */}
                {canInstall && (
                  <button
                    onClick={() => {
                      handleInstallClick();
                      setShowMobileMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-blue-600 hover:text-blue-800 hover:bg-blue-50 flex items-center"
                  >
                    <span className="mr-3">📱</span>
                    Install App
                  </button>
                )}

                <button
                  onClick={() => {
                    onShowSettings();
                    setShowMobileMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 flex items-center"
                >
                  <span className="mr-3">⚙️</span>
                  Settings
                </button>
                <button
                  onClick={() => {
                    onContactUs();
                    setShowMobileMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 flex items-center"
                >
                  <span className="mr-3">📧</span>
                  Contact Us
                </button>
                <button
                  onClick={() => {
                    onChangePassword();
                    setShowMobileMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 flex items-center"
                >
                  <span className="mr-3">🔒</span>
                  Change Password
                </button>
                <button
                  onClick={() => {
                    onShowTerms();
                    setShowMobileMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50 flex items-center"
                >
                  <span className="mr-3">📋</span>
                  Terms & Conditions
                </button>
                <button
                  onClick={() => {
                    onLogout();
                    setShowMobileMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:text-red-900 hover:bg-red-50 flex items-center"
                >
                  <span className="mr-3">🚪</span>
                  Logout
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default DashboardHeader;