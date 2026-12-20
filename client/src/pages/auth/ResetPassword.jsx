import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useToast } from '../../components/common/Toast';

const ResetPassword = () => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const navigate = useNavigate();
  const { addToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      addToast('Passwords do not match', 'error');
      return;
    }
    addToast('Password successfully reset! Please sign in.', 'success');
    navigate('/login');
  };

  return (
    <div className="card w-full max-w-md p-8 bg-white border border-gray-100 shadow-xl space-y-6">
      <div className="text-center space-y-2">
        <Link to="/" className="inline-flex items-center gap-1.5 text-2xl font-black">
          <span className="text-secondary">Bite</span>
          <span className="text-primary">Rush</span>
        </Link>
        <h2 className="text-2xl font-black text-primary">Reset Password</h2>
        <p className="text-xs text-gray-500">Create a new, strong password.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="New Password"
          type="password"
          icon={Lock}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          required
        />
        <Input
          label="Confirm Password"
          type="password"
          icon={Lock}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="••••••••"
          required
        />
        <Button type="submit" className="w-full !py-3">Update Password</Button>
      </form>
    </div>
  );
};

export default ResetPassword;
