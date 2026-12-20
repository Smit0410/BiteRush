import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/common/Toast';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import authService from '../../services/authService';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const { addToast } = useToast();

  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [passData, setPassData] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [passLoading, setPassLoading] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      await updateUser(profileData);
      addToast('Profile updated successfully!', 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to update profile', 'error');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passData.currentPassword || !passData.newPassword) return;
    setPassLoading(true);
    try {
      await authService.changePassword(passData);
      addToast('Password changed successfully!', 'success');
      setPassData({ currentPassword: '', newPassword: '' });
    } catch (err) {
      addToast(err?.message || 'Failed to change password', 'error');
    } finally {
      setPassLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Account Profile</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your personal information and security</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Personal Info */}
        <form onSubmit={handleUpdateProfile} className="card p-6 border border-gray-100 bg-white space-y-4">
          <h3 className="font-bold text-base text-primary">Personal Details</h3>
          <Input
            label="Full Name"
            value={profileData.name}
            onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
            required
          />
          <Input label="Email Address" value={user?.email || ''} disabled />
          <Input
            label="Phone Number"
            value={profileData.phone}
            onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
          />
          <Button type="submit" loading={profileLoading} className="w-full">
            Save Profile
          </Button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="card p-6 border border-gray-100 bg-white space-y-4">
          <h3 className="font-bold text-base text-primary">Security Settings</h3>
          <Input
            label="Current Password"
            type="password"
            value={passData.currentPassword}
            onChange={(e) => setPassData({ ...passData, currentPassword: e.target.value })}
            required
          />
          <Input
            label="New Password"
            type="password"
            value={passData.newPassword}
            onChange={(e) => setPassData({ ...passData, newPassword: e.target.value })}
            required
          />
          <Button type="submit" loading={passLoading} variant="outline" className="w-full">
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
