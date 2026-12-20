import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Phone, ArrowRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/common/Toast';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

const Register = () => {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'customer',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      setError('Name, email, and password are required');
      return;
    }

    setLoading(true);
    try {
      const data = await register(formData);
      addToast('Registration successful! Welcome to BiteRush.', 'success');
      const role = data?.user?.role || data?.role || formData.role;
      const rolePath = {
        restaurant_owner: '/restaurant/dashboard',
        delivery_partner: '/delivery/dashboard',
        customer: '/dashboard',
      }[role] || '/dashboard';
      navigate(rolePath, { replace: true });
    } catch (err) {
      setError(err?.message || 'Registration failed');
      addToast(err?.message || 'Registration failed', 'error');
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
        <h2 className="text-2xl font-black text-primary">Create Account</h2>
        <p className="text-xs text-gray-500">Sign up and discover the flavors of Ahmedabad</p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Full Name"
          name="name"
          icon={User}
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g. Smit Patel"
          required
        />

        <Input
          label="Email Address"
          name="email"
          type="email"
          icon={Mail}
          value={formData.email}
          onChange={handleChange}
          placeholder="smit@example.com"
          required
        />

        <Input
          label="Phone Number"
          name="phone"
          icon={Phone}
          value={formData.phone}
          onChange={handleChange}
          placeholder="9876543210"
        />

        <Input
          label="Password"
          name="password"
          type="password"
          icon={Lock}
          value={formData.password}
          onChange={handleChange}
          placeholder="Minimum 6 characters"
          required
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Join As</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'customer', label: 'Foodie' },
              { id: 'restaurant_owner', label: 'Restaurant' },
              { id: 'delivery_partner', label: 'Rider' },
            ].map((role) => (
              <label
                key={role.id}
                className={`py-2 px-2 text-center text-xs font-bold rounded-xl border cursor-pointer transition-all ${
                  formData.role === role.id
                    ? 'border-secondary bg-secondary/10 text-secondary'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={role.id}
                  checked={formData.role === role.id}
                  onChange={handleChange}
                  className="hidden"
                />
                <span>{role.label}</span>
              </label>
            ))}
          </div>
        </div>

        <Button type="submit" loading={loading} className="w-full !py-3">
          <span>Create Account</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </form>

      <div className="text-center text-xs text-gray-600">
        Already have an account?{' '}
        <Link to="/login" className="text-secondary font-bold hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
};

export default Register;
