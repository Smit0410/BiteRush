import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Utensils, Mail, ArrowLeft, CheckCircle, Send } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Toast from '../../components/common/Toast';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [toast, setToast] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Email address is required');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }
    setError('');

    setLoading(true);
    // Simulate password reset email dispatch
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      setToast({
        message: 'Password reset link sent! Check your inbox.',
        type: 'success',
      });
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-[#4B1416] flex items-center justify-center text-white shadow-xl shadow-amber-900/20">
            <Utensils className="w-6 h-6 text-[#B4691F]" />
          </div>
          <span className="text-3xl font-black text-[#4B1416] tracking-tight">
            Bite<span className="text-[#B4691F]">Rush</span>
          </span>
        </Link>
        <h2 className="text-2xl font-extrabold text-[#4B1416] tracking-tight mt-2">
          Reset Your Password
        </h2>
        <p className="text-xs text-gray-500 mt-1">
          Enter your registered email and we'll send you instructions to reset your password.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xl rounded-3xl sm:px-10 border border-slate-100 space-y-6">
          {submitted ? (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-50 text-green-600 flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-gray-800">Check Your Email</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                We've simulated sending a password reset link to <strong className="text-gray-800">{email}</strong>. Please check your inbox and follow the steps.
              </p>
              <div className="pt-4">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#4B1416] hover:text-[#B4691F] transition"
                >
                  <ArrowLeft className="w-4 h-4" /> Return to Login
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Registered Email Address *
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. name@example.com"
                  error={error}
                />
                {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
              </div>

              <div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#4B1416] hover:bg-[#6B1D1D] text-white py-3 rounded-xl font-bold text-sm shadow flex items-center justify-center gap-2 transition"
                >
                  <Send className="w-4 h-4" />
                  {loading ? 'Sending Instructions...' : 'Send Reset Link'}
                </Button>
              </div>

              <div className="text-center pt-2">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-800 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
