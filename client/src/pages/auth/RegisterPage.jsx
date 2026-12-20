import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Utensils, User, Store, Bike, ArrowRight, ShieldCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import authService from '../../services/authService';
import { useAuth } from '../../hooks/useAuth';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useToast } from '../../components/common/Toast';

const ROLES = [
  { id: 'customer', label: 'Customer', icon: User },
  { id: 'restaurant_owner', label: 'Restaurant Owner', icon: Store },
  { id: 'delivery_partner', label: 'Delivery Partner', icon: Bike },
];

const VEHICLE_TYPES = [
  { value: 'motorcycle', label: 'Motorcycle / Bike' },
  { value: 'scooter', label: 'Electric Scooter / Moped' },
  { value: 'bicycle', label: 'Bicycle' },
];

// Mirrors the server: accepts +91 / spaced input and returns a bare 10-digit number.
const normalizePhone = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
};

const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const auth = useAuth() || {};
  const initialRole = searchParams.get('role') || 'customer';

  const [role, setRole] = useState(initialRole);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    referralCode: (searchParams.get('ref') || '').toUpperCase(),
    // Delivery fields
    vehicleType: 'motorcycle',
    vehicleNumber: '',
    // Terms
    agreeTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Full name is required';
    if (!formData.email.trim()) {
      errs.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = 'Valid email is required';
    }
    if (!formData.phone.trim()) {
      errs.phone = 'Phone number is required';
    } else if (!/^[6-9]\d{9}$/.test(normalizePhone(formData.phone))) {
      errs.phone = 'Enter a valid 10-digit mobile number starting with 6-9';
    }
    if (!formData.password) {
      errs.password = 'Password is required';
    } else if (formData.password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }

    if (role === 'delivery_partner') {
      if (!formData.vehicleNumber.trim()) {
        errs.vehicleNumber = 'Vehicle registration number is required (e.g. GJ-01-AB-1234)';
      }
    }

    if (!formData.agreeTerms) {
      errs.agreeTerms = 'You must agree to the Terms & Conditions';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!validate()) {
      addToast('Please fix all highlighted errors before submitting', 'error');
      return;
    }

    const registerPayload = {
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: normalizePhone(formData.phone),
      password: formData.password,
      role,
      ...(role === 'customer' &&
        formData.referralCode.trim() && { referralCode: formData.referralCode.trim().toUpperCase() }),
      // The API creates the rider profile in the same request, so an account is
      // never left without one when the second call fails.
      ...(role === 'delivery_partner' && {
        vehicleType: formData.vehicleType,
        vehicleNumber: formData.vehicleNumber.toUpperCase().trim(),
      }),
    };

    try {
      setLoading(true);
      const res = typeof auth.register === 'function'
        ? await auth.register(registerPayload)
        : (await authService.register(registerPayload))?.data;

      const registeredRole = res?.role || role;
      const successMessage =
        registeredRole === 'delivery_partner'
          ? 'Rider account created! Your vehicle details are awaiting admin approval.'
          : 'Registration successful! Welcome to BiteRush.';

      addToast(successMessage, 'success');

      navigate(
        registeredRole === 'restaurant_owner'
          ? '/restaurant/dashboard'
          : registeredRole === 'delivery_partner'
          ? '/delivery/dashboard'
          : '/',
        { replace: true }
      );
    } catch (err) {
      const msg = err?.message || 'Registration failed. Please try again.';
      setFormError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg text-center">
        <Link to="/" className="inline-flex items-center gap-2 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-[#4B1416] flex items-center justify-center text-white shadow-xl shadow-amber-900/20">
            <Utensils className="w-6 h-6 text-[#B4691F]" />
          </div>
          <span className="text-3xl font-black text-[#4B1416] tracking-tight">
            Bite<span className="text-[#B4691F]">Rush</span>
          </span>
        </Link>
        <h2 className="text-2xl font-extrabold text-[#4B1416] tracking-tight mt-2">
          Join the BiteRush Community
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Select your account type and start ordering or partnering today
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
        <div className="bg-white py-8 px-6 shadow-xl rounded-3xl sm:px-10 border border-slate-100 space-y-6">
          {/* Role Selector Tabs */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 text-center">
              I want to register as
            </label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-2xl">
              {ROLES.map((r) => {
                const IconComp = r.icon;
                const isSelected = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.id)}
                    className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-white text-[#4B1416] shadow-sm'
                        : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    <IconComp className={`w-4 h-4 mb-1 ${isSelected ? 'text-[#B4691F]' : 'text-gray-400'}`} />
                    <span className="truncate w-full text-center text-[11px]">{r.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Role specific informative banners */}
          {role === 'restaurant_owner' && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Restaurant Partner Note:</strong> Once registered, you will complete your restaurant profile and your kitchen will be reviewed for admin approval before going live.
              </span>
            </div>
          )}

          {role === 'delivery_partner' && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <span>
                <strong>Delivery Fleet Note:</strong> Delivery partners earn ₹40 fixed per delivery in Ahmedabad. Your account requires quick admin verification before taking orders online.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
              <Input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Ramesh Patel"
                error={errors.name}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address *</label>
                <Input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="ramesh@example.com"
                  error={errors.email}
                />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number *</label>
                <Input
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="9876543210"
                  error={errors.phone}
                />
                {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
              </div>
            </div>

            {/* Delivery Partner specific fields */}
            {role === 'delivery_partner' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Vehicle Type *</label>
                  <select
                    name="vehicleType"
                    value={formData.vehicleType}
                    onChange={handleChange}
                    className="w-full text-xs sm:text-sm p-3 rounded-xl border border-gray-200 bg-white font-medium outline-none"
                  >
                    {VEHICLE_TYPES.map((v) => (
                      <option key={v.value} value={v.value}>{v.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Vehicle Plate No. *</label>
                  <Input
                    name="vehicleNumber"
                    value={formData.vehicleNumber}
                    onChange={handleChange}
                    placeholder="GJ-01-XX-1234"
                    error={errors.vehicleNumber}
                  />
                  {errors.vehicleNumber && <p className="text-red-500 text-xs mt-1">{errors.vehicleNumber}</p>}
                </div>
              </div>
            )}

            {role === 'customer' && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Referral Code <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <Input
                  name="referralCode"
                  value={formData.referralCode}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, referralCode: e.target.value.toUpperCase() }))
                  }
                  placeholder="BITERUSH-XXXXXX"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Both you and your friend receive BiteRush rewards after your first delivered order.
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Password *</label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min 6 characters"
                    error={errors.password}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm Password *</label>
                <Input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  error={errors.confirmPassword}
                />
                {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
              </div>
            </div>

            <div className="pt-1">
              <div className="flex items-start">
                <input
                  id="agreeTerms"
                  name="agreeTerms"
                  type="checkbox"
                  checked={formData.agreeTerms}
                  onChange={handleChange}
                  className="h-4 w-4 mt-0.5 text-[#4B1416] focus:ring-[#B4691F] border-gray-300 rounded"
                />
                <label htmlFor="agreeTerms" className="ml-2 block text-xs text-gray-600">
                  I agree to BiteRush's{' '}
                  <span className="text-[#B4691F] underline cursor-pointer">Terms of Service</span> and{' '}
                  <span className="text-[#B4691F] underline cursor-pointer">Privacy Policy</span>.
                </label>
              </div>
              {errors.agreeTerms && <p className="text-red-500 text-xs mt-1">{errors.agreeTerms}</p>}
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
                <span>{formError}</span>
              </div>
            )}

            <div className="pt-2">
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[#B4691F] hover:bg-[#8E4E14] text-white py-3 rounded-xl font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition"
              >
                {loading ? 'Creating Account...' : 'Complete Registration'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </Button>
            </div>
          </form>

          <div className="text-center pt-2">
            <p className="text-xs text-gray-500">
              Already have an account?{' '}
              <Link to="/login" className="text-[#4B1416] font-bold hover:underline">
                Sign In here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
