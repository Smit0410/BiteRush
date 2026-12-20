import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useToast } from '../../components/common/Toast';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const { addToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email) return;
    setSubmitted(true);
    addToast('Password reset link sent to your email.', 'info');
  };

  return (
    <div className="card w-full max-w-md p-8 bg-white border border-gray-100 shadow-xl space-y-6">
      <div className="text-center space-y-2">
        <Link to="/" className="inline-flex items-center gap-1.5 text-2xl font-black">
          <span className="text-secondary">Bite</span>
          <span className="text-primary">Rush</span>
        </Link>
        <h2 className="text-2xl font-black text-primary">Forgot Password?</h2>
        <p className="text-xs text-gray-500">Enter your email and we'll send you recovery instructions.</p>
      </div>

      {submitted ? (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 text-center space-y-2">
          <p className="font-bold text-sm">Check your inbox</p>
          <p>We've sent a password reset link to <strong>{email}</strong>.</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            icon={Mail}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="yourname@example.com"
            required
          />
          <Button type="submit" className="w-full !py-3">Send Reset Link</Button>
        </form>
      )}

      <div className="text-center">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-secondary">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </div>
  );
};

export default ForgotPassword;
