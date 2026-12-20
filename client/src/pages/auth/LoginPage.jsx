import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Utensils, ArrowRight, User, Bike, Store, Eye, EyeOff, AlertCircle } from 'lucide-react';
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

const PORTAL_HOME = {
  customer: '/dashboard',
  restaurant_owner: '/restaurant/dashboard',
  delivery_partner: '/delivery/dashboard',
  admin: '/admin/dashboard',
};

const PORTAL_PREFIX = {
  customer: ['/dashboard', '/cart', '/checkout', '/order-confirmation', '/my-orders', '/track-order', '/profile', '/addresses', '/favourites'],
  restaurant_owner: ['/restaurant'],
  delivery_partner: ['/delivery'],
  admin: ['/admin'],
};

const roleLabel = (role) => ROLES.find((r) => r.id === role)?.label || 'Customer';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAuth() || {};

  const [selectedRole, setSelectedRole] = useState('customer');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const { addToast } = useToast();

  const validate = () => {
    const errs = {};
    if (!formData.email.trim()) {
      errs.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      errs.password = 'Password is required';
    } else if (formData.password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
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

  // Send each role to its own portal. A remembered "from" path is only reused
  // when it belongs to that role, so a customer can never be dropped into the
  // delivery or admin dashboards.
  const handleRoleRedirect = (role) => {
    const from = location.state?.from?.pathname;
    const allowed = PORTAL_PREFIX[role] || [];

    if (from && allowed.some((prefix) => from.startsWith(prefix))) {
      navigate(from, { replace: true });
      return;
    }

    navigate(PORTAL_HOME[role] || PORTAL_HOME.customer, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!validate()) {
      addToast('Please correct the highlighted form errors', 'error');
      return;
    }

    try {
      setLoading(true);
      const credentials = {
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      };

      const res = typeof auth.login === 'function'
        ? await auth.login(credentials)
        : (await authService.login(credentials))?.data;

      const userData = res?.data || res?.user || res;
      if (!userData?.token) {
        throw new Error('Login failed. Please try again.');
      }

      localStorage.setItem('biterush_token', userData.token);

      const userRole = userData.role || selectedRole;

      if (userRole !== selectedRole) {
        addToast(
          `This account is registered as a ${roleLabel(userRole)}. Opening the ${roleLabel(
            userRole
          )} dashboard.`,
          'info'
        );
      } else {
        addToast(`Welcome back, ${userData.name || 'there'}!`, 'success');
      }

      handleRoleRedirect(userRole);
    } catch (err) {
      const message = err?.message || 'Login failed. Please check your email and password.';
      setFormError(message);
      addToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* BiteRush Logo */}
        <Link to="/" className="inline-flex items-center gap-2 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-[#4B1416] flex items-center justify-center text-white shadow-xl shadow-amber-900/20">
            <Utensils className="w-6 h-6 text-[#B4691F]" />
          </div>
          <span className="text-3xl font-black text-[#4B1416] tracking-tight">
            Bite<span className="text-[#B4691F]">Rush</span>
          </span>
        </Link>
        <h2 className="text-2xl font-extrabold text-[#4B1416] tracking-tight mt-2">
          Welcome back to delicious food
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Select your portal and enter your credentials to continue
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl rounded-3xl sm:px-10 border border-slate-100 space-y-6">
          {/* Role Tabs */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 text-center">
              Login As
            </label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-2xl">
              {ROLES.map((r) => {
                const IconComp = r.icon;
                const isSelected = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRole(r.id)}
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <Input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="e.g. name@example.com"
                  error={errors.email}
                />
              </div>
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-700">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-[#B4691F] hover:text-[#8E4E14] font-semibold"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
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

            <div className="flex items-center">
              <input
                id="rememberMe"
                name="rememberMe"
                type="checkbox"
                checked={formData.rememberMe}
                onChange={handleChange}
                className="h-4 w-4 text-[#4B1416] focus:ring-[#B4691F] border-gray-300 rounded"
              />
              <label htmlFor="rememberMe" className="ml-2 block text-xs text-gray-600 font-medium">
                Keep me signed in
              </label>
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-500" />
                <span>{formError}</span>
              </div>
            )}

            <div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[#4B1416] hover:bg-[#6B1D1D] text-white py-3 rounded-xl font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition"
              >
                {loading ? 'Signing In...' : 'Sign In'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </Button>
            </div>
          </form>

          {/* Divider and Register CTA */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-3 text-gray-400 font-medium">New to BiteRush?</span>
            </div>
          </div>

          <div className="text-center">
            <Link
              to={`/register?role=${selectedRole}`}
              className="inline-block w-full py-2.5 px-4 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-slate-50 transition"
            >
              Create a New Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
