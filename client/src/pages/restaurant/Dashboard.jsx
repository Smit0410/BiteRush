import { useState, useEffect } from 'react';
import { ShoppingBag, UtensilsCrossed, TrendingUp, Star } from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import orderService from '../../services/orderService';
import StatsCard from '../../components/dashboard/StatsCard';
import RecentOrdersTable from '../../components/dashboard/RecentOrdersTable';
import Spinner from '../../components/common/Spinner';

const RestaurantDashboard = () => {
  const [restaurant, setRestaurant] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const resRest = await restaurantService.getMyRestaurant();
        const rData = resRest?.data || resRest;
        setRestaurant(rData);

        if (rData?._id) {
          const resOrders = await orderService.getRestaurantOrders();
          const oList = resOrders?.data?.orders || resOrders?.data || [];
          setOrders(Array.isArray(oList) ? oList : []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">{restaurant?.name || 'Restaurant Dashboard'}</h1>
        <p className="text-sm text-gray-500 mt-0.5">Live store management and orders</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard icon={ShoppingBag} label="Total Orders" value={orders.length} color="orange" />
        <StatsCard icon={TrendingUp} label="Daily Revenue" value={`₹${orders.reduce((acc, o) => acc + (o.totalAmount || 0), 0)}`} color="green" />
        <StatsCard icon={UtensilsCrossed} label="Kitchen Status" value={restaurant?.isActive ? 'Active' : 'Paused'} color="blue" />
        <StatsCard icon={Star} label="Rating" value={(restaurant?.avgRating || 4.5).toFixed(1)} color="purple" />
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-primary">Live Orders</h2>
        <RecentOrdersTable orders={orders.slice(0, 10)} role="restaurant_owner" />
      </div>
    </div>
  );
};

export default RestaurantDashboard;
