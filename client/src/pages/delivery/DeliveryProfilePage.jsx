import React, { useState, useEffect, useRef } from 'react';
import {
  Bike,
  ShieldCheck,
  AlertTriangle,
  Save,
  CheckCircle,
  Upload,
  FileText,
  Clock,
  XCircle,
  User,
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

const STATUS_META = {
  pending: {
    label: 'Verification Pending',
    className: 'bg-amber-50 text-amber-800 border-amber-300',
    icon: AlertTriangle,
  },
  under_review: {
    label: 'Under Review',
    className: 'bg-blue-50 text-blue-800 border-blue-200',
    icon: Clock,
  },
  approved: {
    label: 'Verified & Approved',
    className: 'bg-green-50 text-green-700 border-green-200',
    icon: CheckCircle,
  },
  rejected: {
    label: 'Verification Rejected',
    className: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
  resubmission_required: {
    label: 'Resubmission Required',
    className: 'bg-orange-50 text-orange-800 border-orange-300',
    icon: AlertTriangle,
  },
};

const DOCUMENT_SLOTS = [
  { type: 'profilePhoto', label: 'Profile Photo', hint: 'Clear face photo (JPG, PNG, WEBP)' },
  { type: 'license', label: 'Driving Licence', hint: 'Front of your driving licence (photo or PDF)' },
  { type: 'idProof', label: 'ID Proof', hint: 'Aadhaar, PAN or voter ID (photo or PDF)' },
];

const DeliveryProfilePage = () => {
  const { user } = useAuth();
  const fileInputRefs = useRef({});

  const [profile, setProfile] = useState(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [formData, setFormData] = useState({
    vehicleType: 'motorcycle',
    vehicleNumber: '',
    phone: '',
    licenceNumber: '',
    line1: '',
    area: '',
    city: 'Ahmedabad',
    state: 'Gujarat',
    pincode: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingType, setUploadingType] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const applyProfile = (data) => {
    setProfile(data);
    if (!data) return;
    setFormData({
      vehicleType: data.vehicleType || 'motorcycle',
      vehicleNumber: data.vehicleNumber || '',
      phone: data.user?.phone || user?.phone || '',
      licenceNumber: data.licenceNumber || '',
      line1: data.address?.line1 || '',
      area: data.address?.area || '',
      city: data.address?.city || 'Ahmedabad',
      state: data.address?.state || 'Gujarat',
      pincode: data.address?.pincode || '',
    });
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await deliveryService.getProfile();
        applyProfile(res?.data || res);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      licenceNumber: formData.licenceNumber.toUpperCase().trim(),
      phone: formData.phone,
      address: {
        line1: formData.line1.trim(),
        area: formData.area.trim(),
        city: formData.city.trim() || 'Ahmedabad',
        state: formData.state.trim() || 'Gujarat',
        pincode: formData.pincode.trim(),
      },
    };

    try {
      setSaving(true);
      const res = needsProfile
        ? await deliveryService.register(payload)
        : await deliveryService.updateProfile(payload);

      applyProfile(res?.data || res);
      setNeedsProfile(false);
      setToast({
        message: needsProfile
          ? 'Rider profile created. Upload your documents to request verification.'
          : 'Delivery partner profile updated successfully',
        type: 'success',
      });
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update profile', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleFileChange = async (type, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setToast({ message: 'File is too large. Maximum size is 5MB.', type: 'error' });
      return;
    }
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setToast({ message: 'Only JPG, PNG, WEBP or PDF files are allowed.', type: 'error' });
      return;
    }

    try {
      setUploadingType(type);
      const res = await deliveryService.uploadDocument(type, file);
      const updated = res?.data || res;
      setProfile(updated);
      setNeedsProfile(false);
      setToast({ message: 'Document uploaded', type: 'success' });
    } catch (err) {
      setToast({ message: err?.message || 'Upload failed', type: 'error' });
    } finally {
      setUploadingType(null);
    }
  };

  const handleSubmitVerification = async () => {
    try {
      setSubmitting(true);
      const res = await deliveryService.submitVerification();
      const updated = res?.data || res;
      setProfile(updated);
      setToast({ message: 'Verification submitted. The admin team will review it soon.', type: 'success' });
    } catch (err) {
      setToast({ message: err?.message || 'Could not submit verification', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const status = profile?.verificationStatus || (profile?.isApproved ? 'approved' : 'pending');
  const statusMeta = STATUS_META[status] || STATUS_META.pending;
  const StatusIcon = statusMeta.icon;
  const isApproved = status === 'approved';
  const isUnderReview = status === 'under_review';

  const uploadedDocs = {
    license: profile?.documents?.licenseFile?.uploaded,
    idProof: profile?.documents?.idProofFile?.uploaded,
    profilePhoto: profile?.profilePhoto?.uploaded,
  };

  const checklist = [
    { label: 'Vehicle details saved', done: Boolean(profile?.vehicleNumber) },
    { label: 'Driving licence number added', done: Boolean(profile?.licenceNumber) },
    {
      label: 'Address added',
      done: Boolean(
        profile?.address?.line1 &&
          profile?.address?.area &&
          profile?.address?.pincode &&
          /^\d{6}$/.test(profile?.address?.pincode || '')
      ),
    },
    { label: 'Driving licence uploaded', done: Boolean(uploadedDocs.license) },
    { label: 'ID proof uploaded', done: Boolean(uploadedDocs.idProof) },
  ];
  const canSubmit = checklist.every((item) => item.done) && !isApproved && !isUnderReview;

  const docMetaFor = (type) => {
    if (type === 'license') return profile?.documents?.licenseFile;
    if (type === 'idProof') return profile?.documents?.idProofFile;
    return profile?.profilePhoto;
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Rider Profile</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Manage your fleet credentials, documents and verification status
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
            {profile && (
              <span
                className={`inline-flex items-center gap-1.5 border px-4 py-2 rounded-xl font-bold text-xs ${statusMeta.className}`}
              >
                <StatusIcon className="w-4 h-4" />
                {statusMeta.label}
              </span>
            )}
          </div>
        </div>

        {/* Rejection / Resubmission reason */}
        {(status === 'rejected' || status === 'resubmission_required') && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
            <div>
              <p className="font-bold">
                {status === 'rejected' ? 'Your verification was rejected.' : 'Admin requested changes.'}
              </p>
              {profile?.rejectionReason && (
                <p className="mt-1">Reason: {profile.rejectionReason}</p>
              )}
              <p className="mt-1">Update your details or documents below, then submit again.</p>
            </div>
          </div>
        )}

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
                  disabled={isApproved}
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-gray-200 bg-white font-medium outline-none disabled:bg-slate-50 disabled:text-gray-400"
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
                  disabled={isApproved}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Driving Licence Number *
                </label>
                <Input
                  value={formData.licenceNumber}
                  onChange={(e) => setFormData({ ...formData, licenceNumber: e.target.value })}
                  placeholder="e.g. GJ0120240001234"
                  disabled={isApproved}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Registered Phone</label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="10-digit mobile"
                />
              </div>
            </div>

            <div className="pt-2">
              <h3 className="text-xs font-bold text-[#4B1416] uppercase tracking-wider mb-2">
                Residential Address
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Flat / House / Street *</label>
                  <Input
                    value={formData.line1}
                    onChange={(e) => setFormData({ ...formData, line1: e.target.value })}
                    placeholder="e.g. 12, Shanti Apartment, CG Road"
                    disabled={isApproved}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Area *</label>
                  <Input
                    value={formData.area}
                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                    placeholder="e.g. Navrangpura"
                    disabled={isApproved}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">City *</label>
                  <Input
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Ahmedabad"
                    disabled={isApproved}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">State *</label>
                  <Input
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    placeholder="Gujarat"
                    disabled={isApproved}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Pincode *</label>
                  <Input
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    placeholder="6-digit pincode"
                    disabled={isApproved}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button
                type="submit"
                disabled={saving || isApproved}
                className="bg-[#4B1416] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </div>
          </form>
        </div>

        {/* Verification Documents */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[#4B1416]">Verification Documents</h2>
            <p className="text-xs text-gray-500 mt-1">
              These files are private. Only admin reviewers can open them. Max 5MB per file.
            </p>
          </div>

          <div className="space-y-3">
            {DOCUMENT_SLOTS.map((slot) => {
              const meta = docMetaFor(slot.type);
              const uploaded = Boolean(meta?.uploaded);
              const busy = uploadingType === slot.type;
              return (
                <div
                  key={slot.type}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        uploaded ? 'bg-green-100 text-green-700' : 'bg-white text-gray-400 border border-slate-200'
                      }`}
                    >
                      {slot.type === 'profilePhoto' ? <User className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#4B1416] flex items-center gap-2">
                        {slot.label}
                        {uploaded && <CheckCircle className="w-4 h-4 text-green-600" />}
                      </p>
                      <p className="text-[11px] text-gray-500">{slot.hint}</p>
                      {uploaded && (
                        <p className="text-[11px] text-green-700 mt-0.5 break-all">
                          {meta.originalName} • uploaded{' '}
                          {meta.uploadedAt ? new Date(meta.uploadedAt).toLocaleDateString() : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <input
                      ref={(el) => { fileInputRefs.current[slot.type] = el; }}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      onChange={(e) => handleFileChange(slot.type, e)}
                    />
                    <button
                      type="button"
                      disabled={busy || isApproved || isUnderReview}
                      onClick={() => fileInputRefs.current[slot.type]?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#4B1416] hover:bg-slate-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      {busy ? 'Uploading...' : uploaded ? 'Replace' : 'Upload'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Checklist & submit */}
          {!isApproved && (
            <div className="rounded-2xl border border-slate-100 p-4 space-y-3">
              <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">Before you submit</p>
              <ul className="space-y-1.5">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2 text-xs">
                    {item.done ? (
                      <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                    )}
                    <span className={item.done ? 'text-gray-600' : 'text-gray-500'}>{item.label}</span>
                  </li>
                ))}
              </ul>

              {isUnderReview ? (
                <div className="flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs text-blue-800">
                  <Clock className="w-4 h-4 flex-shrink-0" />
                  Your documents are with the admin team. You will be notified when the review is done.
                </div>
              ) : (
                <Button
                  type="button"
                  onClick={handleSubmitVerification}
                  disabled={!canSubmit || submitting}
                  className="w-full sm:w-auto bg-[#B4691F] hover:bg-[#8E4E14] text-white text-xs sm:text-sm font-bold px-6 py-2.5 rounded-xl shadow flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {submitting ? 'Submitting...' : 'Submit for Verification'}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeliveryProfilePage;
