import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

/**
 * Campaign calculation constants and functions
 */
const CPV = {
  "banner": {
    "all": 0.016,     // 1.6 cents - highest (access to entire user base)
    "bus": 0.010,     // 1.0 cents - medium (larger segment, targeted)
    "private": 0.008   // 0.8 cents - lowest (smallest segment, most targeted)
  },
  "interstitial": {
    "all": 0.045,     // 4.5 cents - highest (full reach + premium format)
    "bus": 0.035,     // 3.5 cents - medium (bus audience + premium)
    "private": 0.030   // 3.0 cents - lowest (targeted + premium)
  }
};

const DAILY_CAP = {
  "banner": {
    "all": 8000,      // Full daily capacity
    "bus": Math.floor(8000 * 0.65),    // 5,200 - bus users more frequent
    "private": Math.floor(8000 * 0.35)  // 2,800 - fewer private vehicle users
  },
  "interstitial": {
    "all": 1500,      // Limited to protect user experience
    "bus": Math.floor(1500 * 0.65),    // 975 - bus segment
    "private": Math.floor(1500 * 0.35)  // 525 - private segment
  }
};

const calculateCampaignSummary = (adType, audience, budget, startDate, endDate) => {
  // Map frontend audience values to calculation values
  const audienceMap = {
    'all': 'all',
    'bus_users': 'bus',
    'private_users': 'private'
  };
  
  const mappedAudience = audienceMap[audience] || 'all';
  
  // Get CPV and daily cap
  const cpv = CPV[adType][mappedAudience];
  const dailyCap = DAILY_CAP[adType][mappedAudience];
  
  // Calculate duration
  const start = new Date(startDate);
  const end = new Date(endDate);
  const durationDays = Math.max(1, Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1);
  
  // Calculate maximum deliverable views
  const maxDeliverable = dailyCap * durationDays;
  
  // Calculate potential views from budget
  const potentialViews = Math.floor(budget / cpv);
  
  // Guaranteed views is minimum of potential and deliverable
  const guaranteedViews = Math.min(potentialViews, maxDeliverable);
  
  // Calculate effective CPV
  const effectiveCpv = guaranteedViews > 0 ? (budget / guaranteedViews) : cpv;
  
  return {
    budget: `$${budget.toFixed(2)}`,
    estimatedViews: guaranteedViews.toLocaleString(),
    duration: durationDays,
    costPerView: `$${effectiveCpv.toFixed(4)}`
  };
};

/**
 * CreateAdForm Component
 * User-friendly form for advertisement campaign requests
 * Sends email notification to administrator for campaign coordination and payment processing
 */
const CreateAdForm = ({ onClose, onSubmit }) => {
  // Advertisement details state
  const [adData, setAdData] = useState({
    title: '',
    content: '',
    image_url: '',
    click_url: '',
    ad_type: 'banner',
    target_audience: 'all',
    total_budget: 50,
    start_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end_date: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });

  // Advertiser contact information state
  const [advertiserData, setAdvertiserData] = useState({
    company_name: '',
    contact_name: '',
    contact_email: '',
    contact_phone: ''
  });

  // Form state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  
  // Campaign summary state
  const [campaignSummary, setCampaignSummary] = useState({
    budget: '$50.00',
    estimatedViews: '0',
    duration: 1,
    costPerView: '$0.0000'
  });

  // Calculate campaign summary whenever relevant fields change
  useEffect(() => {
    const summary = calculateCampaignSummary(
      adData.ad_type,
      adData.target_audience,
      parseFloat(adData.total_budget) || 0,
      adData.start_date,
      adData.end_date
    );
    setCampaignSummary(summary);
  }, [adData.ad_type, adData.target_audience, adData.total_budget, adData.start_date, adData.end_date]);

  // Clear image URL when switching to banner ad
  useEffect(() => {
    if (adData.ad_type === 'banner') {
      setAdData(prev => ({
        ...prev,
        image_url: ''
      }));
    }
  }, [adData.ad_type]);

  // Ad type options
  const adTypes = [
    { value: 'banner', label: 'Banner Ad', description: 'Displays at top of pages' },
    { value: 'interstitial', label: 'Full Screen Ad', description: 'Popup ads' }
  ];

  // Target audience options
  const targetAudiences = [
    { value: 'all', label: 'All Users', description: 'Everyone using the app' },
    { value: 'bus_users', label: 'Bus Users', description: 'Users who view public buses' },
    { value: 'private_users', label: 'Private Vehicle Users', description: 'Users with private vehicles' }
  ];

  // Budget presets
  const budgetPresets = [
    { value: 50, label: '$50 - Starter', description: '~5,000 views' },
    { value: 100, label: '$100 - Standard', description: '~10,000 views' },
    { value: 250, label: '$250 - Premium', description: '~25,000 views' },
    { value: 500, label: '$500 - Business', description: '~50,000 views' },
    { value: 1000, label: '$1,000 - Enterprise', description: '~100,000 views' }
  ];

  const handleAdChange = (field, value) => {
    setAdData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAdvertiserChange = (field, value) => {
    setAdvertiserData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validation
    if (!adData.title || !adData.content) {
      setError('Please fill in advertisement title and content');
      setLoading(false);
      return;
    }

    if (!advertiserData.company_name || !advertiserData.contact_name || !advertiserData.contact_email || !advertiserData.contact_phone) {
      setError('Please fill in all contact information');
      setLoading(false);
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(advertiserData.contact_email)) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    // Date validation
    const startDate = new Date(adData.start_date);
    const endDate = new Date(adData.end_date);
    const today = new Date();
    
    if (startDate < today) {
      setError('Start date cannot be in the past');
      setLoading(false);
      return;
    }

    if (endDate <= startDate) {
      setError('End date must be after start date');
      setLoading(false);
      return;
    }

    // Budget validation
    if (adData.total_budget < 10) {
      setError('Minimum budget is $10');
      setLoading(false);
      return;
    }

    try {
      const requestData = {
        ...adData,
        ...advertiserData,
        start_date: new Date(adData.start_date).toISOString(),
        end_date: new Date(adData.end_date).toISOString()
      };

      const response = await axios.post(`${API}/advertisements/request`, requestData);
      
      if (response.data.status === 'success') {
        setSuccess(true);
        setTimeout(() => {
          onSubmit();
        }, 3000);
      }
    } catch (error) {
      console.error('Failed to submit advertisement request:', error);
      setError(error.response?.data?.detail || 'Failed to submit advertisement request');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="text-green-600 text-6xl mb-4">✓</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Campaign Request Submitted!</h2>
            <p className="text-gray-600 mb-4">
              Your advertisement campaign request has been sent to our team. 
              We'll contact you within 24 hours to discuss payment and campaign setup.
            </p>
            <div className="bg-blue-50 border border-blue-200 p-3 rounded text-sm text-blue-800">
              <strong>Campaign Summary:</strong><br/>
              • Budget: {campaignSummary.budget}<br/>
              • Estimated Views: {campaignSummary.estimatedViews}<br/>
              • Duration: {campaignSummary.duration} days<br/>
              • Cost Per View: {campaignSummary.costPerView}<br/>
              • Type: {adTypes.find(t => t.value === adData.ad_type)?.label}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-800">Create Advertisement Campaign</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Advertisement Details Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">
              📢 Advertisement Details
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Advertisement Title *
                </label>
                <input
                  type="text"
                  value={adData.title}
                  onChange={(e) => handleAdChange('title', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Best Local Restaurant, Sale 50% Off, New Service Launch"
                  maxLength={60}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">{adData.title.length}/60 characters</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Advertisement Content *
                </label>
                <textarea
                  value={adData.content}
                  onChange={(e) => handleAdChange('content', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Describe your product or service. What makes it special? Include call-to-action."
                  rows={4}
                  maxLength={200}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">{adData.content.length}/200 characters</p>
              </div>

              {/* MOVED: Advertisement Type and Target Audience - NOW ABOVE IMAGE URL */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Advertisement Type
                  </label>
                  <div className="space-y-2">
                    {adTypes.map(type => (
                      <div key={type.value} className="flex items-center">
                        <input
                          type="radio"
                          id={type.value}
                          name="ad_type"
                          value={type.value}
                          checked={adData.ad_type === type.value}
                          onChange={(e) => handleAdChange('ad_type', e.target.value)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        />
                        <label htmlFor={type.value} className="ml-2 flex-1">
                          <div className="text-sm font-medium text-gray-700">{type.label}</div>
                          <div className="text-xs text-gray-500">{type.description}</div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Target Audience
                  </label>
                  <div className="space-y-2">
                    {targetAudiences.map(audience => (
                      <div key={audience.value} className="flex items-center">
                        <input
                          type="radio"
                          id={audience.value}
                          name="target_audience"
                          value={audience.value}
                          checked={adData.target_audience === audience.value}
                          onChange={(e) => handleAdChange('target_audience', e.target.value)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        />
                        <label htmlFor={audience.value} className="ml-2 flex-1">
                          <div className="text-sm font-medium text-gray-700">{audience.label}</div>
                          <div className="text-xs text-gray-500">{audience.description}</div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* CONDITIONAL: Image URL - Only shown for Full Screen Ads */}
              {adData.ad_type === 'interstitial' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Image URL (Required for Full Screen Ads)
                  </label>
                  <input
                    type="url"
                    value={adData.image_url}
                    onChange={(e) => handleAdChange('image_url', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="https://example.com/your-image.jpg"
                  />
                  <p className="text-xs text-gray-500 mt-1">High-resolution images work best (1200x630px recommended)</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Website URL (Optional)
                </label>
                <input
                  type="url"
                  value={adData.click_url}
                  onChange={(e) => handleAdChange('click_url', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="https://your-website.com"
                />
                <p className="text-xs text-gray-500 mt-1">When users click your ad, they'll be taken to this website in a new tab</p>
              </div>
            </div>
          </div>

          {/* Budget and Schedule Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">
              💰 Budget & Schedule
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Campaign Budget
                </label>
                <div className="space-y-2">
                  {budgetPresets.map(preset => (
                    <div key={preset.value} className="flex items-center">
                      <input
                        type="radio"
                        id={`budget-${preset.value}`}
                        name="budget"
                        value={preset.value}
                        checked={adData.total_budget === preset.value}
                        onChange={(e) => handleAdChange('total_budget', parseInt(e.target.value))}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                      />
                      <label htmlFor={`budget-${preset.value}`} className="ml-2 flex-1">
                        <div className="text-sm font-medium text-gray-700">{preset.label}</div>
                        <div className="text-xs text-gray-500">{preset.description}</div>
                      </label>
                    </div>
                  ))}
                  <div className="flex items-center">
                    <input
                      type="radio"
                      id="custom-budget"
                      name="budget"
                      checked={!budgetPresets.some(p => p.value === adData.total_budget)}
                      onChange={() => {}}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                    />
                    <label htmlFor="custom-budget" className="ml-2 flex-1">
                      <div className="text-sm font-medium text-gray-700">Custom Amount</div>
                      <input
                        type="number"
                        value={adData.total_budget}
                        onChange={(e) => handleAdChange('total_budget', parseInt(e.target.value) || 0)}
                        className="mt-1 w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                        min="10"
                        max="10000"
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Campaign Schedule
                </label>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={adData.start_date}
                      onChange={(e) => handleAdChange('start_date', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">End Date</label>
                    <input
                      type="date"
                      value={adData.end_date}
                      onChange={(e) => handleAdChange('end_date', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      min={adData.start_date}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Campaign Summary */}
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <h4 className="font-semibold text-green-800 mb-2">📊 Campaign Summary</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <div className="text-green-600 font-medium">Budget</div>
                  <div className="text-green-800">{campaignSummary.budget}</div>
                </div>
                <div>
                  <div className="text-green-600 font-medium">Estimated Views</div>
                  <div className="text-green-800">{campaignSummary.estimatedViews}</div>
                </div>
                <div>
                  <div className="text-green-600 font-medium">Duration</div>
                  <div className="text-green-800">{campaignSummary.duration} days</div>
                </div>
                <div>
                  <div className="text-green-600 font-medium">Cost per View</div>
                  <div className="text-green-800">{campaignSummary.costPerView}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Advertiser Contact Information Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">
              🏢 Advertiser Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company/Business Name *
                </label>
                <input
                  type="text"
                  value={advertiserData.company_name}
                  onChange={(e) => handleAdvertiserChange('company_name', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Your business name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contact Person *
                </label>
                <input
                  type="text"
                  value={advertiserData.contact_name}
                  onChange={(e) => handleAdvertiserChange('contact_name', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Your full name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={advertiserData.contact_email}
                  onChange={(e) => handleAdvertiserChange('contact_email', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="business@example.com"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={advertiserData.contact_phone}
                  onChange={(e) => handleAdvertiserChange('contact_phone', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., +1-555-123-4567"
                  required
                />
              </div>
            </div>
          </div>

          {/* Information Box */}
          <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <h4 className="font-semibold text-blue-800 mb-2">💡 Campaign Process</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Your campaign request will be reviewed within 24 hours</li>
              <li>• We'll contact you to discuss payment options and campaign details</li>
              <li>• Payment is required before campaign activation</li>
              <li>• Campaigns typically go live within 2-3 business days after payment</li>
              <li>• You'll receive detailed analytics and performance reports</li>
              <li>• Changes to active campaigns may incur additional fees</li>
            </ul>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Submitting...
                </span>
              ) : (
                'Submit Campaign Request'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateAdForm;