import { Link } from 'react-router-dom';
import { ShoppingBag, Heart, MapPin, Gift, ArrowRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import StatsCard from '../../components/dashboard/StatsCard';

const CustomerDashboard = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Hello, {user?.name || 'Foodie'}!</h1>
        <p className="text-sm text-gray-500 mt-1">Welcome to your BiteRush member portal.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard icon={Gift} label="Reward Points" value={user?.rewardPoints || 0} color="orange" />
        <StatsCard icon={ShoppingBag} label="Active Orders" value="Live Tracking" color="blue" />
        <StatsCard icon={Heart} label="Favourites" value="Saved Spots" color="purple" />
        <StatsCard icon={MapPin} label="Delivery Areas" value="Ahmedabad" color="green" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <Link to="/restaurants" className="card p-6 border border-gray-100 flex items-center justify-between hover:scale-[1.02] transition-all">
          <div>
            <h3 className="font-bold text-base text-primary">Hungry? Order Food</h3>
            <p className="text-xs text-gray-500 mt-0.5">Explore restaurants nearby</p>
          </div>
          <ArrowRight className="w-5 h-5 text-secondary" />
        </Link>

        <Link to="/my-orders" className="card p-6 border border-gray-100 flex items-center justify-between hover:scale-[1.02] transition-all">
          <div>
            <h3 className="font-bold text-base text-primary">Track Recent Orders</h3>
            <p className="text-xs text-gray-500 mt-0.5">Check delivery progress</p>
          </div>
          <ArrowRight className="w-5 h-5 text-secondary" />
        </Link>

        <Link to="/food-for-everyone" className="card p-6 border border-gray-100 flex items-center justify-between hover:scale-[1.02] transition-all">
          <div>
            <h3 className="font-bold text-base text-primary">Food for Everyone</h3>
            <p className="text-xs text-gray-500 mt-0.5">Donate or claim meals</p>
          </div>
          <ArrowRight className="w-5 h-5 text-secondary" />
        </Link>
      </div>
    </div>
  );
};

export default CustomerDashboard;
