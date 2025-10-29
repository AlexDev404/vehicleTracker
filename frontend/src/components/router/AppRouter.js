/*
 * App Router Component
 * 
 * Handles main application routing between user and admin interfaces
 * Manages authentication states and renders appropriate components
 * Now includes URL path detection for direct links to registration
 */

import React, { useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useAdminAuth } from '../../contexts/AuthContext';

// Components
import VehicleTracker from '../User/VehicleTracker';
import AdminPanel from '../Admin/AdminPanel';
import Login from '../Auth/Login';
import Register from '../Auth/Register';
import ForgotPassword from '../Auth/ForgotPassword';
import AdminLogin from '../Auth/AdminLogin';
import LoadingScreen from '../shared/LoadingScreen';

const AppRouter = ({ authMode, setAuthMode }) => {
  const { user, loading } = useAuth();
  const { admin, loading: adminLoading } = useAdminAuth();

  // Detect URL path and set appropriate authMode on component mount
  useEffect(() => {
    const path = window.location.pathname;
    const searchParams = new URLSearchParams(window.location.search);
    
    // If user visits /register directly, set authMode to 'register'
    if (path === '/register') {
      setAuthMode('register');
    }
    // If user visits /forgot-password directly, set authMode to 'forgot-password'
    else if (path === '/forgot-password') {
      setAuthMode('forgot-password');
    }
    // If user visits /admin directly, set authMode to 'admin'
    else if (path === '/admin_access') {
      setAuthMode('admin');
    }
    // If user visits root and no specific mode is set, default to user login
    else if (path === '/' && !authMode) {
      setAuthMode('user');
    }
  }, []); // Only run on mount

  // Update URL when authMode changes (optional - for better UX)
  useEffect(() => {
    if (!user && !admin) {
      const currentPath = window.location.pathname;
      let newPath = '';
      
      switch (authMode) {
        case 'register':
          newPath = '/register';
          break;
        case 'forgot-password':
          newPath = '/forgot-password';
          break;
        case 'admin':
          newPath = '/admin';
          break;
        default:
          newPath = '/';
          break;
      }
      
      // Only update URL if it's different (prevent infinite loops)
      if (currentPath !== newPath) {
        window.history.pushState({}, '', newPath + window.location.search);
      }
    }
  }, [authMode, user, admin]);

  // Show loading screen while authentication state is being determined
  if (loading || adminLoading) {
    return <LoadingScreen />;
  }

  // Admin authentication flow
  if (authMode === 'admin') {
    if (!admin) {
      return <AdminLogin onBackToUser={() => setAuthMode('user')} />;
    }
    return <AdminPanel />;
  }

  // User authentication flow
  if (!user) {
    switch (authMode) {
      case 'register':
        return <Register onSwitchToLogin={() => setAuthMode('user')} />;
      case 'forgot-password':
        return <ForgotPassword onBackToLogin={() => setAuthMode('user')} />;
      default:
        return (
          <Login 
            onSwitchToRegister={() => setAuthMode('register')}
            onSwitchToForgotPassword={() => setAuthMode('forgot-password')}
          />
        );
    }
  }

  // Authenticated user - show main application
  return <VehicleTracker />;
};

export default AppRouter;