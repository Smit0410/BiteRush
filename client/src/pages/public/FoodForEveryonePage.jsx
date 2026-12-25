import React, { useState, useEffect } from 'react';
import { HeartHandshake, Utensils, ShieldAlert, Sparkles, Filter, CheckCircle, PlusCircle } from 'lucide-react';
import donationService from '../../services/donationService';
import { useAuth } from '../../hooks/useAuth';
import DonationCard from '../../components/donation/DonationCard';
import DonationForm from '../../components/donation/DonationForm';
import ClaimModal from '../../components/donation/ClaimModal';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Toast from '../../components/common/Toast';

const FOOD_SAFETY_TIPS = [
  'Freshly Prepared: Food should be prepared within the last 4-6 hours or stored under safe refrigeration.',
  'Hygienic Packaging: Ensure sealed containers, foil wraps, or clean boxes preventing contamination during transit.',
  'Clear Description: Specify whether food is vegetarian, non-vegetarian, contains allergens (dairy, nuts), or spices.',
  'Immediate Pickup: Schedule convenient times so food remains fresh and ready to consume upon claiming.',
];

const FoodForEveryonePage = () => {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('browse'); // 'browse' | 'donate'
  const [donations, setDonations] = useState([]);
  const [stats, setStats] = useState({ totalDonations: 0, mealsShared: 0 });
  const [loading, setLoading] = useState(true);
  const [foodTypeFilter, setFoodTypeFilter] = useState('all'); // 'all' | 'veg' | 'non-veg'
  const [selectedDonationForClaim, setSelectedDonationForClaim] = useState(null);
  const [toast, setToast] = useState(null);
  const [donationSuccessMsg, setDonationSuccessMsg] = useState(null);

  const fetchStatsAndDonations = async () => {
    try {
      setLoading(true);
      const [statsRes, donRes] = await Promise.allSettled([
        donationService.getStats(),
        donationService.getAll({ status: 'available' }),
      ]);

      if (statsRes.status === 'fulfilled') {
        const sData = statsRes.value?.data || statsRes.value;
        setStats({
          totalDonations: sData?.totalDonations ?? sData?.total ?? 0,
          mealsShared: sData?.mealsShared ?? sData?.totalMeals ?? 0,
        });
      }

      if (donRes.status === 'fulfilled') {
        const dData = donRes.value?.data || donRes.value;
        setDonations(Array.isArray(dData) ? dData : dData?.donations || []);
      }
    } catch (err) {
      setToast({ message: 'Error retrieving donation listings', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatsAndDonations();
  }, []);

  const handleClaimSuccess = () => {
    setSelectedDonationForClaim(null);
    setToast({
      message: 'Claim request submitted! Please coordinate pickup details with the donor.',
      type: 'success',
    });
    fetchStatsAndDonations();
  };

  const handleDonateSuccess = (createdDonation) => {
    setDonationSuccessMsg(
      'Thank you! Your donation has been listed and is now visible to the community.'
    );
    setToast({ message: 'Donation created successfully! Thank you for your kindness.', type: 'success' });
    setActiveTab('browse');
    fetchStatsAndDonations();
  };

  const filteredDonations = donations.filter((d) => {
    if (foodTypeFilter === 'all') return true;
    return d.foodType === foodTypeFilter;
  });

  return (
    <div className="min-h-screen bg-[#FBF5E9] pb-16">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-[#4B1416] via-[#6B1D1D] to-[#4B1416] text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 bg-[#B4691F] text-white text-xs font-bold px-4 py-1.5 rounded-full uppercase tracking-wider shadow">
            <HeartHandshake className="w-4 h-4" /> Community Food Initiative
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Help Feed Someone Today
          </h1>
          <p className="text-amber-100 text-sm sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Every day in Ahmedabad, meals go unconsumed while someone sleeps hungry. BiteRush bridges generous donors with neighbors and community shelters.
          </p>

          {/* Stats Badges */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-6 sm:gap-12">
            <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/10 text-center min-w-[160px]">
              <span className="block text-3xl sm:text-4xl font-black text-[#B4691F]">
                {stats.totalDonations}+
              </span>
              <span className="text-xs uppercase tracking-wide text-amber-200 font-semibold mt-1 block">
                Total Donations
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/10 text-center min-w-[160px]">
              <span className="block text-3xl sm:text-4xl font-black text-[#B4691F]">
                {stats.mealsShared}+
              </span>
              <span className="text-xs uppercase tracking-wide text-amber-200 font-semibold mt-1 block">
                Meals Shared
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Navigation Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-white p-1.5 rounded-2xl shadow-lg border border-slate-100 inline-flex">
            <button
              onClick={() => setActiveTab('browse')}
              className={`flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all ${
                activeTab === 'browse'
                  ? 'bg-[#4B1416] text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Utensils className="w-4 h-4" />
              <span>Browse Donations</span>
              <span
                className={`ml-1 text-xs px-2 py-0.5 rounded-full ${
                  activeTab === 'browse' ? 'bg-white/20 text-white' : 'bg-slate-100 text-gray-600'
                }`}
              >
                {donations.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('donate')}
              className={`flex items-center gap-2 px-4 sm:px-6 lg:px-8 py-3 rounded-xl font-bold text-xs sm:text-sm transition-all ${
                activeTab === 'donate'
                  ? 'bg-[#4B1416] text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <PlusCircle className="w-4 h-4 text-[#B4691F]" />
              <span>Donate Food</span>
            </button>
          </div>
        </div>

        {/* Success Alert if just donated */}
        {donationSuccessMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-green-50 border border-green-200 text-green-900 text-sm flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <span>{donationSuccessMsg}</span>
            </div>
            <button
              onClick={() => setDonationSuccessMsg(null)}
              className="text-xs text-green-700 underline font-semibold ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Tab 1: Browse Donations */}
        {activeTab === 'browse' && (
          <div className="space-y-6">
            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5" /> Food Type:
                </span>
                <button
                  onClick={() => setFoodTypeFilter('all')}
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    foodTypeFilter === 'all'
                      ? 'bg-[#4B1416] text-white border-[#4B1416]'
                      : 'bg-white text-gray-600 border-gray-200'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setFoodTypeFilter('veg')}
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    foodTypeFilter === 'veg'
                      ? 'bg-green-600 text-white border-green-600'
                      : 'bg-white text-gray-600 border-gray-200'
                  }`}
                >
                  Pure Veg
                </button>
                <button
                  onClick={() => setFoodTypeFilter('non-veg')}
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    foodTypeFilter === 'non-veg'
                      ? 'bg-red-600 text-white border-red-600'
                      : 'bg-white text-gray-600 border-gray-200'
                  }`}
                >
                  Non-Veg
                </button>
              </div>

              <div className="text-xs text-gray-400">
                Showing {filteredDonations.length} available donations
              </div>
            </div>

            {loading ? (
              <div className="py-20 flex justify-center">
                <Spinner size="lg" />
              </div>
            ) : filteredDonations.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredDonations.map((donation) => (
                  <DonationCard
                    key={donation._id}
                    donation={donation}
                    onClaimClick={(don) => setSelectedDonationForClaim(don)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No food donations right now"
                description="Check back soon, or if you have surplus meals to spare, be the first to donate today."
                actionText="Donate Surplus Food"
                onAction={() => setActiveTab('donate')}
              />
            )}
          </div>
        )}

        {/* Tab 2: Donate Food */}
        {activeTab === 'donate' && (
          <div className="max-w-2xl mx-auto bg-white p-6 sm:p-10 rounded-3xl shadow-sm border border-slate-100">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-[#4B1416]">List Surplus Food</h2>
              <p className="text-xs text-gray-500 mt-1">
                Enter details below to publish your available food for community pickup.
              </p>
            </div>
            <DonationForm onSuccess={handleDonateSuccess} />
          </div>
        )}

        {/* Claim Modal */}
        {selectedDonationForClaim && (
          <ClaimModal
            isOpen={Boolean(selectedDonationForClaim)}
            donation={selectedDonationForClaim}
            onClose={() => setSelectedDonationForClaim(null)}
            onClaimSuccess={handleClaimSuccess}
          />
        )}

        {/* Food Safety & Guidelines Card */}
        <div className="mt-16 bg-white rounded-3xl p-8 shadow-sm border border-slate-100 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#4B1416]">Food Safety & Donation Guidelines</h2>
              <p className="text-xs text-gray-500">Please review these essential safety protocols before donating or claiming</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {FOOD_SAFETY_TIPS.map((tip, index) => (
              <div key={index} className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-gray-600">
                <span className="w-5 h-5 rounded-full bg-[#4B1416] text-white flex-shrink-0 flex items-center justify-center font-bold text-[10px]">
                  {index + 1}
                </span>
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FoodForEveryonePage;
