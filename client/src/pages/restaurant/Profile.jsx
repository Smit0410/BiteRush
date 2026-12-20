import { useState, useEffect } from 'react';
import restaurantService from '../../services/restaurantService';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { useToast } from '../../components/common/Toast';

const RestaurantProfile = () => {
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await restaurantService.getMyRestaurant();
        setRestaurant(res?.data || res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!restaurant?._id) return;
    setSaving(true);
    try {
      await restaurantService.update(restaurant._id, restaurant);
      addToast('Restaurant profile updated successfully!', 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to update restaurant profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Restaurant Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your store details and business preferences</p>
      </div>

      <form onSubmit={handleSave} className="card p-6 border border-gray-100 bg-white space-y-4">
        <Input
          label="Restaurant Name"
          value={restaurant?.name || ''}
          onChange={(e) => setRestaurant({ ...restaurant, name: e.target.value })}
          required
        />
        <Input
          label="Cuisine Types (comma separated)"
          value={Array.isArray(restaurant?.cuisineType) ? restaurant.cuisineType.join(', ') : restaurant?.cuisineType || ''}
          onChange={(e) => setRestaurant({ ...restaurant, cuisineType: e.target.value.split(',').map(s => s.trim()) })}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Estimated Delivery Time"
            value={restaurant?.estimatedDeliveryTime || '30-40 mins'}
            onChange={(e) => setRestaurant({ ...restaurant, estimatedDeliveryTime: e.target.value })}
          />
          <Input
            label="Minimum Order (₹)"
            type="number"
            value={restaurant?.minOrder ?? 150}
            onChange={(e) => setRestaurant({ ...restaurant, minOrder: Number(e.target.value) })}
          />
        </div>

        <div className="flex justify-end pt-4">
          <Button type="submit" loading={saving}>Save Changes</Button>
        </div>
      </form>
    </div>
  );
};

export default RestaurantProfile;
