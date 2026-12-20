import React, { useState, useEffect } from 'react';
import {
  Bike,
  User,
  Phone,
  Mail,
  ShieldCheck,
  AlertTriangle,
  Save,
  CheckCircle,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import deliveryService from '../../services/deliveryService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const VEHICLE_OPTIONS = [
  { value: 'motorcycle', label: 'Motorcycle / Bike' },
  { value: 'scooter', label: 'Electric Scooter / Moped' },
  { value: 'bicycle', label: 'Bicycle' },
];

const DeliveryProfilePage = () => {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [formData, setFormData] = useState({
    vehicleType: 'motorcycle',
    vehicleNumber: '',
    phone: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await deliveryService.getProfile();
        const data = res?.data || res;
        setProfile(data);

        if (data) {
          setFormData({
            vehicleType: data.vehicleType || 'motorcycle',
            vehicleNumber: data.vehicleNumber || '',
            phone: data.user?.phone || user?.phone || '',
          });
        }
      } catch (err) {
        // Accounts created before the rider profile was part of registration
        // have no DeliveryPartner document yet - let them finish it here.
        if (err?.statusCode === 404 || err?.status === 404) {
          setNeedsProfile(true);
        } else {
          setToast({ message: err?.message || 'Failed to retrieve delivery profile', type: 'error' });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.vehicleNumber.trim()) {
      setToast({ message: 'Vehicle registration number is required', type: 'error' });
      return;
    }

    const payload = {
      vehicleType: formData.vehicleType,
      vehicleNumber: formData.vehicleNumber.toUpperCase().trim(),
    };

    try {
      setSaving(true);
      const res = needsProfile
        ? await deliveryService.register(payload)
        : await deliveryService.updateProfile(payload);

      setProfile(res?.data || res);
      setNeedsProfile(false);
      setToast({
        message: needsProfile
          ? 'Rider profile created. An admin will verify your details shortly.'
          : 'Delivery partner profile updated successfully',
        type: 'success',
      });
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update profile', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const isApproved = profile?.isApproved;

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Rider Profile</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage your fleet credentials and vehicle registration details
          </p>
        </div>

        {needsProfile && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
            <span>
              <strong>Complete your rider profile:</strong> add your vehicle details below to finish
              setting up your delivery account. An admin will then verify it.
            </span>
          </div>
        )}

        {/* Status & Identity Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-16 h-16 rounded-2xl bg-[#4B1416] text-white flex items-center justify-center font-extrabold text-2xl shadow">
              <Bike className="w-8 h-8 text-[#B4691F]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#4B1416]">
                {profile?.user?.name || user?.name || 'Rider Partner'}
              </h2>
              <p className="text-xs text-gray-400">{profile?.user?.email || user?.email}</p>
            </div>
          </div>

          <div>
            {isApproved ? (
              <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 px-4 py-2 rounded-xl font-bold text-xs">
                <CheckCircle className="w-4 h-4 text-green-600" />
                Verified & Approved
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-300 px-4 py-2 rounded-xl font-bold text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Pending Admin Approval
              </span>
            )}
          </div>
        </div>

        {/* Form Details */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-6">
          <h2 className="text-lg font-bold text-[#4B1416] border-b pb-3">Vehicle & Contact Details</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Vehicle Type *</label>
                <select
                  value={formData.vehicleType}
                  onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-gray-200 bg-white font-medium outline-none"
                >
                  {VEHICLE_OPTIONS.map((v) => (
                    <option key={v.value} value={v.value}>{v.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Vehicle Registration Plate *
                </label>
                <Input
                  value={formData.vehicleNumber}
                  onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
                  placeholder="e.g. GJ-01-AB-1234"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Registered Phone</label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="10-digit mobile"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Registered Email (Read-Only)
                </label>
                <Input
                  disabled
                  value={profile?.user?.email || user?.email || ''}
                  className="bg-slate-50 text-gray-400 cursor-not-allowed"
                />
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#4B1416] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DeliveryProfilePage;
