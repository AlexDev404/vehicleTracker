import { useState, useEffect } from 'react';

/**
 * Custom hook for PWA installation functionality
 * Handles beforeinstallprompt event and provides install methods
 */
export const usePWAInstall = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // console.log('🔍 PWA Hook Debug - Starting checks...');
    
    // Enhanced install detection with detailed logging
    const checkInstalled = () => {
      // Method 1: Check display-mode
      const standaloneMatch = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
      // console.log('🔍 Standalone display mode:', standaloneMatch);
      
      // Method 2: Check iOS Safari standalone mode  
      const iosStandalone = window.navigator && window.navigator.standalone;
      // console.log('🔍 iOS standalone:', iosStandalone);
      
      // Method 3: Check localStorage
      const localStorageInstalled = localStorage.getItem('pwa-installed') === 'true';
      // console.log('🔍 localStorage pwa-installed:', localStorageInstalled);
      
      // Method 4: Check minimal-ui
      const minimalUiMatch = window.matchMedia && window.matchMedia('(display-mode: minimal-ui)').matches;
      // console.log('🔍 Minimal UI mode:', minimalUiMatch);
      
      // console.log('🔍 Current URL:', window.location.href);
      // console.log('🔍 User Agent:', navigator.userAgent);
      
      const isInstalled = standaloneMatch || iosStandalone || localStorageInstalled || minimalUiMatch;
      // console.log('🔍 Final isInstalled result:', isInstalled);
      
      if (isInstalled) {
        setIsInstalled(true);
        setCanInstall(false);
        localStorage.setItem('pwa-installed', 'true');
        return true;
      }
      
      return false;
    };

    // Check on mount
    const installed = checkInstalled();
    // console.log('🔍 Initial install check result:', installed);
    
    if (!installed) {
      // Only show install option if not installed
      const wasInstallable = localStorage.getItem('pwa-installable');
      // console.log('🔍 Was installable (localStorage):', wasInstallable);
      if (wasInstallable === 'true') {
        // console.log('🔍 Setting canInstall to true from localStorage');
        setCanInstall(true);
      }
    }

    // Listen for beforeinstallprompt event
    const handleBeforeInstallPrompt = (e) => {
      // console.log('📱 beforeinstallprompt event fired');
      e.preventDefault();
      setDeferredPrompt(e);
      setCanInstall(true);
      localStorage.setItem('pwa-installable', 'true');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const installApp = async () => {
    // if (!deferredPrompt) return false;

    try {
      // Show the install prompt
      deferredPrompt.prompt();
      
      // Wait for the user to respond to the prompt
      const { outcome } = await deferredPrompt.userChoice;
      
      // console.log(`User response to install prompt: ${outcome}`);
      
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setCanInstall(false);
      }
      
      // Clear the deferredPrompt variable
      setDeferredPrompt(null);
      setCanInstall(false);
      
      return outcome === 'accepted';
    } catch (error) {
      console.error('Error during app installation:', error);
      return false;
    }
  };

  const showInstallInstructions = () => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isAndroid = /Android/.test(navigator.userAgent);
    
    let instructions = '';
    
    if (isIOS) {
      instructions = 'To install this app on your iOS device:\n\n1. Tap the Share button (square with arrow)\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add" to confirm';
    } else if (isAndroid) {
      instructions = 'To install this app on your Android device:\n\n1. Tap the menu button (three dots)\n2. Tap "Install app" or "Add to Home screen"\n3. Tap "Install" to confirm';
    } else {
      instructions = 'To install this app:\n\n1. Look for the install icon in your browser address bar\n2. Click it and follow the prompts\n3. Or use your browser\'s menu to "Install" or "Add to desktop"';
    }
    
    alert(instructions);
  };

  // console.log('🔍 Hook returning:', { canInstall, isInstalled, installApp, showInstallInstructions });
  
  return {
    canInstall,
    isInstalled,
    installApp,
    showInstallInstructions
  };
};