import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/common/Toast';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const Login = () => {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError('Please fill in both email and password');
      return;
    }

    setLoading(true);
    try {
      const data = await login(formData);
      addToast('Welcome back to BiteRush!', 'success');
      const role = data?.user?.role || data?.role;
      const redirectPath = location.state?.from?.pathname;
      if (redirectPath) {
        navigate(redirectPath, { replace: true });
      } else {
        const rolePath = {
          restaurant_owner: '/restaurant/dashboard',
          delivery_partner: '/delivery/dashboard',
          admin: '/admin/dashboard',
          customer: '/dashboard',
        }[role] || '/dashboard';
        navigate(rolePath, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Invalid email or password');
      addToast(err?.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card w-full max-w-md p-8 bg-white border border-gray-100 shadow-xl space-y-6">
      <div className="text-center space-y-2">
        <Link to="/" className="inline-flex items-center gap-1.5 text-2xl font-black">
          <span className="text-secondary">Bite</span>
          <span className="text-primary">Rush</span>
        </Link>
        <h2 className="text-2xl font-black text-primary">Welcome Back</h2>
        <p className="text-xs text-gray-500">Sign in to order food or manage your portal</p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email Address"
          name="email"
          type="email"
          icon={Mail}
          value={formData.email}
          onChange={handleChange}
          placeholder="yourname@example.com"
          required
        />

        <Input
          label="Password"
          name="password"
          type="password"
          icon={Lock}
          value={formData.password}
          onChange={handleChange}
          placeholder="••••••••"
          required
        />

        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 cursor-pointer text-gray-600">
            <input type="checkbox" className="rounded text-secondary focus:ring-secondary" />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password" className="text-secondary font-semibold hover:underline">
            Forgot Password?
          </Link>
        </div>

        <Button type="submit" loading={loading} className="w-full !py-3">
          <span>Sign In</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </form>

      <div className="text-center text-xs text-gray-600">
        Don't have an account?{' '}
        <Link to="/register" className="text-secondary font-bold hover:underline">
          Sign up
        </Link>
      </div>
    </div>
  );
};

export default Login;
