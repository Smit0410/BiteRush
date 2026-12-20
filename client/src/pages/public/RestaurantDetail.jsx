import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import restaurantService from '../../services/restaurantService';
import dishService from '../../services/dishService';
import DishCard from '../../components/dish/DishCard';
import Spinner from '../../components/common/Spinner';
import StarRating from '../../components/common/StarRating';
import { Clock, Bike, MapPin, IndianRupee } from 'lucide-react';

const RestaurantDetail = () => {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resRest, resDishes] = await Promise.all([
          restaurantService.getById(id),
          dishService.getByRestaurant(id),
        ]);
        setRestaurant(resRest?.data || resRest);
        const dishList = resDishes?.data || resDishes || [];
        setDishes(Array.isArray(dishList) ? dishList : []);
      } catch (err) {
        console.error('Failed to load restaurant details:', err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchData();
  }, [id]);

  if (loading) return <Spinner fullScreen />;
  if (!restaurant) return <div className="text-center py-20">Restaurant not found.</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Restaurant Header Banner */}
      <div className="card p-6 border border-gray-100 bg-white">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-primary">{restaurant.name}</h1>
            <p className="text-sm text-gray-500 mt-1">
              {Array.isArray(restaurant.cuisineType) ? restaurant.cuisineType.join(', ') : restaurant.cuisineType}
            </p>
            <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-2">
              <MapPin className="w-3.5 h-3.5 text-secondary" />
              <span>{restaurant.address?.area || 'Ahmedabad'}, Gujarat</span>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-2xl border border-gray-100">
            <div className="text-center pr-4 border-r border-gray-200">
              <div className="flex items-center gap-1 justify-center">
                <StarRating rating={restaurant.avgRating || 4.2} max={1} size={16} />
                <span className="font-bold text-base text-gray-900">{(restaurant.avgRating || 4.2).toFixed(1)}</span>
              </div>
              <span className="text-[11px] text-gray-400">Rating</span>
            </div>
            <div className="text-center pr-4 border-r border-gray-200">
              <span className="font-bold text-base text-gray-900 flex items-center justify-center">
                <Clock className="w-3.5 h-3.5 mr-0.5 text-gray-400" />
                {restaurant.estimatedDeliveryTime || '35m'}
              </span>
              <span className="text-[11px] text-gray-400">Delivery</span>
            </div>
            <div className="text-center">
              <span className="font-bold text-base text-gray-900 flex items-center justify-center">
                <IndianRupee className="w-3.5 h-3.5" />
                {restaurant.minOrder || 150}
              </span>
              <span className="text-[11px] text-gray-400">Min Order</span>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Sections */}
      <div>
        <h2 className="text-2xl font-black text-primary mb-6">Menu Items ({dishes.length})</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {dishes.map((dish) => (
            <DishCard key={dish._id || dish.id} dish={dish} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default RestaurantDetail;
