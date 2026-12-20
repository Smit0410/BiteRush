import { useState, useEffect } from 'react';
import restaurantService from '../../services/restaurantService';
import RestaurantCard from '../../components/restaurant/RestaurantCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { Store } from 'lucide-react';

const Restaurants = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRestaurants = async () => {
      try {
        const res = await restaurantService.getAll({ isActive: true });
        const list = res?.data?.restaurants || res?.data || res || [];
        setRestaurants(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error('Failed to load restaurants:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRestaurants();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-extrabold text-primary">All Restaurants</h1>
        <p className="text-sm text-gray-500 mt-1">Explore authentic eateries and cloud kitchens in Ahmedabad.</p>
      </div>

      {loading ? (
        <Spinner />
      ) : restaurants.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No restaurants found"
          message="Check back soon as more food partners are joining BiteRush daily!"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {restaurants.map((rest) => (
            <RestaurantCard key={rest._id || rest.id} restaurant={rest} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Restaurants;
