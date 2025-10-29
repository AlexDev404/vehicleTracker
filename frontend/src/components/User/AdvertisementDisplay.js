import React, { useEffect } from 'react';

/**
 * Advertisement Display Component
 * Handles banner and interstitial ads
 */
const AdvertisementDisplay = ({ 
  allPublicAds, 
  currentBannerIndex, 
  setCurrentBannerIndex,
  showInterstitial,
  setShowInterstitial,
  currentAd,
  setCurrentAd,
  onAdView,
  onAdClick
}) => {
  // Get banner ads
  const getBannerAds = () => {
    return allPublicAds.filter(ad => ad.ad_type === 'banner' && ad.is_active);
  };

  // Get interstitial ads
  const getInterstitialAds = () => {
    return allPublicAds.filter(ad => ad.ad_type === 'interstitial' && ad.is_active);
  };

  // Rotate banner ads every 10 seconds
  useEffect(() => {
    const bannerAds = getBannerAds();
    if (bannerAds.length > 0) {
      const interval = setInterval(() => {
        setCurrentBannerIndex((prev) => (prev + 1) % bannerAds.length);
      }, 10000);
      return () => clearInterval(interval);
    }
  }, [allPublicAds, setCurrentBannerIndex]);

  // Track banner ad view when displayed
  useEffect(() => {
    const bannerAds = getBannerAds();
    const currentBanner = bannerAds[currentBannerIndex];
    if (currentBanner && onAdView) {
      onAdView(currentBanner.id);
    }
  }, [currentBannerIndex, allPublicAds, onAdView]);

  // Show interstitial ads every 2 minutes
  useEffect(() => {
    const interstitialAds = getInterstitialAds();
    if (interstitialAds.length > 0) {
      const interval = setInterval(() => {
        const randomAd = interstitialAds[Math.floor(Math.random() * interstitialAds.length)];
        setCurrentAd(randomAd);
        setShowInterstitial(true);
      }, 120000); // 2 minutes
      return () => clearInterval(interval);
    }
  }, [allPublicAds, setCurrentAd, setShowInterstitial]);

  // Track interstitial ad view when displayed
  useEffect(() => {
    if (showInterstitial && currentAd && onAdView) {
      onAdView(currentAd.id);
    }
  }, [showInterstitial, currentAd, onAdView]);

  const handleAdClick = (ad, adType = 'unknown') => {
    // console.log(`📊 ${adType} ad clicked:`, { adId: ad.id, title: ad.title, adType });
    onAdClick(ad.id, adType);
    if (ad.click_url) {
      window.open(ad.click_url, '_blank');
    }
  };

  const bannerAds = getBannerAds();
  const currentBanner = bannerAds[currentBannerIndex];

  return (
    <>
      {/* Banner Advertisement */}
      {currentBanner && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <h3 className="font-semibold text-yellow-800">{currentBanner.title}</h3>
              <p className="text-yellow-700 text-sm mt-1">{currentBanner.content}</p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-yellow-600">Ad</span>
              {currentBanner.click_url && (
                <button
                  onClick={() => handleAdClick(currentBanner, 'banner')}
                  className="bg-yellow-600 text-white px-3 py-1 rounded text-sm hover:bg-yellow-700 transition-colors"
                >
                  Learn More
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interstitial Advertisement Modal */}
      {showInterstitial && currentAd && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000] p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-gray-900">{currentAd.title}</h2>
              <button
                onClick={() => setShowInterstitial(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            
            <div className="mb-4">
              <p className="text-gray-700">{currentAd.content}</p>
              {currentAd.image_url && (
                <img 
                  src={currentAd.image_url} 
                  alt={currentAd.title}
                  className="mt-3 w-full h-48 object-cover rounded-lg"
                />
              )}
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowInterstitial(false)}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Close
              </button>
              {currentAd.click_url && (
                <button
                  onClick={() => {
                    handleAdClick(currentAd, 'interstitial');
                    setShowInterstitial(false);
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Learn More
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AdvertisementDisplay;