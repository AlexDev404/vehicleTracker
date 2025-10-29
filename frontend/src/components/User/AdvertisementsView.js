/*
 * Enhanced Advertisements View Component
 * 
 * Advertisement creation and management interface with enhanced features:
 * - Advertisement request system with email notifications to administrator
 * - Company contact information collection for campaign coordination
 * - Campaign performance metrics and budget tracking
 * - Distinct email notification functions for future payment automation
 * 
 * FEATURES TO EDIT:
 * - Advertisement request form: Modify form fields in CreateAdForm component
 * - Campaign display: Update advertisement card layout and metrics
 * - Contact information: Add/remove advertiser contact fields
 * - Email notifications: Customize email content sent to administrator
 * 
 * LOCATION IN CODE: Search for "AdvertisementsView" function
 */

import React, { useState, useEffect } from 'react';
import { formatCurrency } from '../../utils/config';
import CreateAdForm from '../Forms/CreateAdForm';

/**
 * Advertisement Card Component
 * Displays individual advertisement with metrics and performance data
 */
const AdvertisementCard = ({ ad }) => {
  const isActive = new Date(ad.start_date) <= new Date() && new Date(ad.end_date) >= new Date();
  const budgetPercentage = (ad.spent_budget / ad.total_budget) * 100;
  
  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <h3 className="font-semibold text-lg text-gray-900">{ad.title}</h3>
        <div className="flex flex-col items-end space-y-1">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
            ad.ad_type === 'banner' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
          }`}>
            {ad.ad_type === 'banner' ? '📄 Banner' : '📱 Interstitial'}
          </span>
          <span className={`px-2 py-1 rounded-full text-xs ${
            isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
          }`}>
            {isActive ? '✅ Active' : '📅 Scheduled'}
          </span>
        </div>
      </div>
      
      <p className="text-sm text-gray-600 mb-4">{ad.content}</p>
      
      {/* Campaign Metrics */}
      <div className="space-y-3">
        {/* Budget Progress */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-medium text-gray-700">Budget Progress</span>
            <span className="text-xs text-gray-600">
              {formatCurrency(ad.spent_budget)} / {formatCurrency(ad.total_budget)}
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full" 
              style={{ width: `${Math.min(budgetPercentage, 100)}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-1">{budgetPercentage.toFixed(1)}% spent</p>
        </div>

        {/* Campaign Details */}
        <div className="text-xs text-gray-500 space-y-1">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p><strong>Cost per view:</strong> {formatCurrency(ad.cost_per_view)}</p>
            </div>
            <div>
              <p><strong>Target:</strong> {ad.target_audience}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p><strong>Start:</strong> {new Date(ad.start_date).toLocaleDateString()}</p>
            </div>
            <div>
              <p><strong>End:</strong> {new Date(ad.end_date).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Enhanced Advertisements View Component
 * Advertisement management with request functionality
 */
const AdvertisementsView = ({ ads, onRefresh, enableSwipe, disableSwipe }) => {
  const [showRequestForm, setShowRequestForm] = useState(false);

  const anyModalOpen = showRequestForm;

  useEffect(() => {
    if (!enableSwipe || !disableSwipe) return;   // parent didn’t pass helpers
    anyModalOpen ? disableSwipe() : enableSwipe();
  }, [anyModalOpen, enableSwipe, disableSwipe]);

  // Calculate statistics
  const totalAds = ads.length;
  const activeAds = ads.filter(ad => {
    const now = new Date();
    return new Date(ad.start_date) <= now && new Date(ad.end_date) >= now;
  }).length;
  const totalBudget = ads.reduce((sum, ad) => sum + ad.total_budget, 0);
  const spentBudget = ads.reduce((sum, ad) => sum + ad.spent_budget, 0);

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Advertisement Management</h2>
          <p className="text-sm text-gray-600 mt-1">
            Create and manage advertising campaigns
          </p>
        </div>
        <button
          onClick={() => setShowRequestForm(true)}
          className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
        >
          Create Advertisement
        </button>
      </div>

      {/* Statistics Dashboard */}
      {totalAds > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="text-blue-600 text-2xl mr-3">📢</div>
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Campaigns</p>
                <p className="text-2xl font-bold text-blue-800">{totalAds}</p>
                <p className="text-xs text-blue-600">{activeAds} currently active</p>
              </div>
            </div>
          </div>
          
          <div className="bg-green-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="text-green-600 text-2xl mr-3">✅</div>
              <div>
                <p className="text-sm text-green-600 font-medium">Active Campaigns</p>
                <p className="text-2xl font-bold text-green-800">{activeAds}</p>
                <p className="text-xs text-green-600">currently running</p>
              </div>
            </div>
          </div>
          
          <div className="bg-purple-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="text-purple-600 text-2xl mr-3">💰</div>
              <div>
                <p className="text-sm text-purple-600 font-medium">Total Budget</p>
                <p className="text-2xl font-bold text-purple-800">{formatCurrency(totalBudget)}</p>
                <p className="text-xs text-purple-600">across all campaigns</p>
              </div>
            </div>
          </div>
          
          <div className="bg-yellow-50 rounded-lg p-4">
            <div className="flex items-center">
              <div className="text-yellow-600 text-2xl mr-3">📊</div>
              <div>
                <p className="text-sm text-yellow-600 font-medium">Budget Spent</p>
                <p className="text-2xl font-bold text-yellow-800">{formatCurrency(spentBudget)}</p>
                <p className="text-xs text-yellow-600">
                  {totalBudget > 0 ? Math.round((spentBudget / totalBudget) * 100) : 0}% of total
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Advertisements List */}
      {totalAds === 0 ? (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📢</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No advertisements created yet</h3>
          <p className="text-gray-600 mb-4">
            Create your first advertising campaign to start reaching users
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Submit a campaign request and get contacted for setup and payment coordination
          </p>
          <button
            onClick={() => setShowRequestForm(true)}
            className="bg-green-600 text-white px-6 py-3 rounded-md hover:bg-green-700 transition-colors"
          >
            Create Your First Campaign
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {ads.map((ad) => (
            <AdvertisementCard key={ad.id} ad={ad} />
          ))}
        </div>
      )}

      {/* Instructions and Tips */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-medium text-gray-800 mb-2">📱 How Advertisement Campaigns Work:</h4>
        <div className="text-sm text-gray-600 space-y-1">
          <p>• <strong>Submit a request</strong> with your campaign details and contact information</p>
          <p>• <strong>Administrator coordination</strong> - you'll be contacted for campaign approval</p>
          <p>• <strong>Banner ads</strong> appear at the top of the application for all users</p>
          <p>• <strong>Interstitial ads</strong> are full-screen popups between user interactions</p>
          <p>• <strong>Budget tracking</strong> shows real-time campaign performance and spending</p>
        </div>
      </div>

      {/* Advertisement Request Form Modal */}
      {showRequestForm && (
        <CreateAdForm
          onClose={() => setShowRequestForm(false)}
          onSubmit={() => {
            setShowRequestForm(false);
            onRefresh();
          }}
        />
      )}
    </div>
  );
};

export default AdvertisementsView;