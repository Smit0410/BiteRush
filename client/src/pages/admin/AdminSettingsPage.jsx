import React, { useState, useEffect } from 'react';
import {
  Shield,
  User,
  Phone,
  Mail,
  Lock,
  Settings,
  Save,
  CheckCircle,
  IndianRupee,
  Award,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import authService from '../../services/authService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const AdminSettingsPage = () => {
  const { user, refreshUser } = useAuth();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        email: user.email || '',
      });
    }
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!profileForm.name.trim()) {
      setToast({ message: 'Name is required', type: 'error' });
      return;
    }

    try {
      setSavingProfile(true);
      await authService.updateProfile({
        name: profileForm.name,
        phone: profileForm.phone,
      });
      if (typeof refreshUser === 'function') refreshUser();
      setToast({ message: 'Admin profile updated successfully', type: 'success' });
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update profile', type: 'error' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      setToast({ message: 'Please provide both current and new password', type: 'error' });
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setToast({ message: 'New password must be at least 6 characters', type: 'error' });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setToast({ message: 'Passwords do not match', type: 'error' });
      return;
    }

    try {
      setSavingPassword(true);
      await authService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setToast({ message: 'Admin password changed successfully', type: 'success' });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update password', type: 'error' });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">System & Admin Settings</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage admin credentials and review global platform delivery parameters
          </p>
        </div>

        {/* Global Platform Settings (Display Only) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
          <div className="flex items-center gap-2 border-b pb-4">
            <Settings className="w-5 h-5 text-[#B4691F]" />
            <h2 className="text-lg font-bold text-[#4B1416]">Global Platform Parameters (Read-Only)</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                Standard Delivery Fee
              </span>
              <p className="text-2xl font-black text-[#4B1416] mt-1">₹40</p>
              <p className="text-[11px] text-gray-400 mt-0.5">Fixed per customer order</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                Rider Payout Rate
              </span>
              <p className="text-2xl font-black text-green-600 mt-1">₹40</p>
              <p className="text-[11px] text-gray-400 mt-0.5">Direct compensation per delivery</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                Reward Points per Donation
              </span>
              <p className="text-2xl font-black text-[#B4691F] mt-1">50 pts</p>
              <p className="text-[11px] text-gray-400 mt-0.5">Credited to donors on meal claim</p>
            </div>
          </div>
        </div>

        {/* Admin Profile Details */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-lg font-bold text-[#4B1416]">Admin Profile</h2>
            <p className="text-xs text-gray-400">Update your primary administrative contact details</p>
          </div>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
                <Input
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  placeholder="Admin Name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Phone</label>
                <Input
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="Phone number"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Admin Email (System Identifier)
              </label>
              <Input
                disabled
                value={profileForm.email}
                className="bg-slate-50 text-gray-400 cursor-not-allowed"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                disabled={savingProfile}
                className="bg-[#4B1416] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {savingProfile ? 'Saving...' : 'Update Details'}
              </Button>
            </div>
          </form>
        </div>

        {/* Change Admin Password */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-lg font-bold text-[#4B1416]">Change Security Password</h2>
            <p className="text-xs text-gray-400">Enforce strong security for platform admin authorization</p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-lg">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Current Password *</label>
              <Input
                type="password"
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                }
                placeholder="Current password"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">New Password *</label>
              <Input
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                }
                placeholder="Min 6 characters"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm New Password *</label>
              <Input
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                }
                placeholder="Repeat new password"
              />
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={savingPassword}
                className="bg-[#4B1416] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow"
              >
                {savingPassword ? 'Changing Password...' : 'Change Password'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminSettingsPage;
