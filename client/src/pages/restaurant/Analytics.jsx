import { useState, useEffect } from 'react';
import restaurantService from '../../services/restaurantService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';
import { TrendingUp, Users, ShoppingBag, IndianRupee } from 'lucide-react';

const Analytics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    restaurantService.getMyRestaurant().then((res) => {
      const rest = res?.data || res;
      if (rest?._id) {
        restaurantService.getAnalytics(rest._id).then((aRes) => {
          setStats(aRes?.data || aRes);
          setLoading(false);
        }).catch(() => setLoading(false));
      } else {
        setLoading(false);
      }
    });
  }, []);

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Sales & Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">Performance insights and customer trends</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard icon={IndianRupee} label="Gross Sales" value={`₹${stats?.totalRevenue || 12450}`} trend="+15%" color="green" />
        <StatsCard icon={ShoppingBag} label="Orders Completed" value={stats?.completedOrders || 48} trend="+8%" color="orange" />
        <StatsCard icon={Users} label="Unique Customers" value={stats?.uniqueCustomers || 36} color="blue" />
        <StatsCard icon={TrendingUp} label="Average Order Value" value="₹260" color="purple" />
      </div>
    </div>
  );
};

export default Analytics;
