import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  Lock,
  Award,
  Calendar,
  ShoppingBag,
  ChevronDown,
  ChevronUp,
  Save,
  CheckCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import authService from '../../services/authService';
import rewardService from '../../services/rewardService';
import orderService from '../../services/orderService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const ProfilePage = () => {
  const { user, refreshUser } = useAuth() || {};

  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    dateOfBirth: user?.dateOfBirth ? String(user.dateOfBirth).slice(0, 10) : '',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });

  const [passwordSectionOpen, setPasswordSectionOpen] = useState(false);
  const [rewardPoints, setRewardPoints] = useState(user?.rewardPoints || 0);
  const [totalOrdersCount, setTotalOrdersCount] = useState(0);
  const [redeemedCoupon, setRedeemedCoupon] = useState(null);

  const [profileLoading, setProfileLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        phone: user.phone || '',
        email: user.email || '',
        dateOfBirth: user.dateOfBirth ? String(user.dateOfBirth).slice(0, 10) : '',
      });
      setRewardPoints(user.rewardPoints || 0);
    }

    // Fetch user order stats
    orderService.getMyOrders({ limit: 1 })
      .then((res) => {
        const d = res?.data || res;
        setTotalOrdersCount(d?.total || 0);
      })
      .catch(() => {});
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!profileData.name.trim()) {
      setToast({ message: 'Name cannot be empty', type: 'error' });
      return;
    }
    if (!profileData.phone.trim()) {
      setToast({ message: 'Phone number cannot be empty', type: 'error' });
      return;
    }

    try {
      setProfileLoading(true);
      await authService.updateProfile({
        name: profileData.name,
        phone: profileData.phone,
        dateOfBirth: profileData.dateOfBirth || null,
      });
      if (typeof refreshUser === 'function') refreshUser();
      setToast({ message: 'Profile details updated successfully', type: 'success' });
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update profile', type: 'error' });
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwordData.currentPassword || !passwordData.newPassword) {
      setToast({ message: 'Please enter both current and new passwords', type: 'error' });
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setToast({ message: 'New password must be at least 6 characters', type: 'error' });
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmNewPassword) {
      setToast({ message: 'New passwords do not match', type: 'error' });
      return;
    }

    try {
      setPasswordLoading(true);
      await authService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setToast({ message: 'Password updated successfully!', type: 'success' });
      setPasswordData({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      setPasswordSectionOpen(false);
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update password', type: 'error' });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleRedeemPoints = async () => {
    if (rewardPoints < 100) {
      setToast({ message: 'You need at least 100 points to redeem a discount coupon', type: 'error' });
      return;
    }

    try {
      setRedeemLoading(true);
      const res = await rewardService.redeem();
      const data = res?.data || res;
      const code = data?.couponCode || data?.code || '';
      if (!code) throw new Error('Points were redeemed but no voucher code was returned');
      setRedeemedCoupon(code);
      setRewardPoints((prev) =>
        typeof data?.remainingPoints === 'number' ? data.remainingPoints : Math.max(0, prev - 100)
      );
      setToast({
        message: res?.message || `Success! Your promo code is: ${code}`,
        type: 'success',
      });
      if (typeof refreshUser === 'function') refreshUser();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to redeem points', type: 'error' });
    } finally {
      setRedeemLoading(false);
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '—';

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header with Avatar & User Info */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#4B1416] to-amber-800 text-white flex items-center justify-center font-extrabold text-3xl shadow-lg shadow-amber-950/20">
              {profileData.name
                ? profileData.name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()
                : 'U'}
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1">
            <h1 className="text-2xl font-extrabold text-[#4B1416]">{profileData.name || 'BiteRush User'}</h1>
            <p className="text-xs text-gray-500">{profileData.email}</p>
            <div className="pt-2 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-gray-400" /> Member since {memberSince}
              </span>
              <span className="flex items-center gap-1">
                <ShoppingBag className="w-3.5 h-3.5 text-gray-400" /> {totalOrdersCount} Total Orders
              </span>
            </div>
          </div>
        </div>

        {/* Reward Points Card */}
        <div className="rounded-3xl bg-gradient-to-r from-orange-500 via-[#B4691F] to-amber-600 text-white p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-inner">
              <Award className="w-8 h-8 text-white" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-orange-100 block">
                BiteRush Loyalty Rewards
              </span>
              <h2 className="text-3xl font-black">{rewardPoints} Points</h2>
              <p className="text-xs text-orange-100 mt-0.5">
                Earn 10 points for every donation or order. Redeem 100 points for a ₹50 off coupon!
              </p>
            </div>
          </div>

          <button
            onClick={handleRedeemPoints}
            disabled={redeemLoading || rewardPoints < 100}
            className="bg-white text-[#B4691F] hover:bg-orange-50 active:scale-95 disabled:opacity-50 font-extrabold text-xs sm:text-sm px-6 py-3 rounded-2xl shadow transition whitespace-nowrap"
          >
            {redeemLoading ? 'Redeeming...' : 'Redeem Points'}
          </button>
        </div>

        {redeemedCoupon && (
          <div className="p-4 rounded-2xl bg-green-50 border border-green-200 text-green-900 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-green-600" />
              <span>
                Generated Coupon Code:{' '}
                <strong className="font-mono text-sm uppercase bg-white px-2 py-0.5 rounded border border-green-300">
                  {redeemedCoupon}
                </strong>{' '}
                (Apply at checkout for ₹50 off)
              </span>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(redeemedCoupon);
                setToast({ message: 'Coupon code copied!', type: 'success' });
              }}
              className="text-xs font-bold text-green-800 underline"
            >
              Copy
            </button>
          </div>
        )}

        {/* Edit Profile Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-xl font-bold text-[#4B1416]">Personal Information</h2>
            <p className="text-xs text-gray-500">Update your primary contact info</p>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                <Input
                  value={profileData.name}
                  onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
                <Input
                  value={profileData.phone}
                  onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                  placeholder="10-digit mobile number"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Date of Birth
              </label>
              <Input
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={profileData.dateOfBirth || ''}
                onChange={(e) => setProfileData({ ...profileData, dateOfBirth: e.target.value })}
              />
              <p className="text-[11px] text-gray-400 mt-1">
                Used only to send your birthday reward. Your full date of birth is never shown publicly.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Email Address (Read-Only)
              </label>
              <Input
                type="email"
                disabled
                value={profileData.email}
                className="bg-slate-50 text-gray-500 cursor-not-allowed"
              />
              <p className="text-[11px] text-gray-400 mt-1">Email address cannot be changed.</p>
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                disabled={profileLoading}
                className="bg-[#4B1416] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {profileLoading ? 'Saving Changes...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </div>

        {/* Expandable Change Password Section */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <button
            type="button"
            onClick={() => setPasswordSectionOpen(!passwordSectionOpen)}
            className="w-full p-6 sm:p-8 flex items-center justify-between text-left hover:bg-slate-50 transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#4B1416] flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#4B1416]">Security & Password</h3>
                <p className="text-xs text-gray-400">Update your account login password</p>
              </div>
            </div>

            {passwordSectionOpen ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </button>

          {passwordSectionOpen && (
            <div className="px-6 pb-8 sm:px-8 border-t border-slate-100 pt-6">
              <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Current Password *
                  </label>
                  <Input
                    type="password"
                    value={passwordData.currentPassword}
                    onChange={(e) =>
                      setPasswordData({ ...passwordData, currentPassword: e.target.value })
                    }
                    placeholder="Enter current password"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    New Password *
                  </label>
                  <Input
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) =>
                      setPasswordData({ ...passwordData, newPassword: e.target.value })
                    }
                    placeholder="Minimum 6 characters"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Confirm New Password *
                  </label>
                  <Input
                    type="password"
                    value={passwordData.confirmNewPassword}
                    onChange={(e) =>
                      setPasswordData({ ...passwordData, confirmNewPassword: e.target.value })
                    }
                    placeholder="Re-enter new password"
                  />
                </div>

                <div className="pt-2">
                  <Button
                    type="submit"
                    disabled={passwordLoading}
                    className="bg-[#4B1416] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow"
                  >
                    {passwordLoading ? 'Updating Password...' : 'Update Password'}
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
