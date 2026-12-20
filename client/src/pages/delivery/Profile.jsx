import { useState, useEffect } from 'react';
import deliveryService from '../../services/deliveryService';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { useToast } from '../../components/common/Toast';

const DeliveryProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    deliveryService.getProfile().then((res) => {
      setProfile(res?.data || res);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await deliveryService.updateProfile(profile);
      addToast('Rider profile updated!', 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Rider Profile</h1>
        <p className="text-sm text-gray-500 mt-0.5">Vehicle details and delivery settings</p>
      </div>

      <form onSubmit={handleSave} className="card p-6 border border-gray-100 bg-white space-y-4">
        <Input
          label="Vehicle Type (e.g. Bike, Scooter)"
          value={profile?.vehicle?.type || 'Bike'}
          onChange={(e) => setProfile({ ...profile, vehicle: { ...profile?.vehicle, type: e.target.value } })}
        />
        <Input
          label="Vehicle Registration Number"
          value={profile?.vehicle?.registrationNumber || 'GJ-01-AB-1234'}
          onChange={(e) => setProfile({ ...profile, vehicle: { ...profile?.vehicle, registrationNumber: e.target.value } })}
        />
        <div className="flex justify-end pt-4">
          <Button type="submit" loading={saving}>Save Rider Details</Button>
        </div>
      </form>
    </div>
  );
};

export default DeliveryProfile;
