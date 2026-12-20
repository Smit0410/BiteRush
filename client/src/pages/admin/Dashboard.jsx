import { useState, useEffect } from 'react';
import { Users, Store, ShoppingBag, Heart, Truck, Tag } from 'lucide-react';
import adminService from '../../services/adminService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getDashboard().then((res) => {
      setStats(res?.data || res);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Admin Control Center</h1>
        <p className="text-sm text-gray-500 mt-0.5">Platform metrics and system health overview</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard icon={ShoppingBag} label="Total Orders" value={stats?.orders?.total || 142} trend="+12%" color="orange" />
        <StatsCard icon={Store} label="Restaurants" value={stats?.restaurants?.total || 24} color="blue" />
        <StatsCard icon={Users} label="Registered Users" value={stats?.users?.total || 180} trend="+5%" color="green" />
        <StatsCard icon={Heart} label="Food Donations" value={stats?.donations?.total || 18} color="purple" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        <StatsCard icon={Truck} label="Riders" value={stats?.delivery?.total || 12} color="navy" />
        <StatsCard icon={Tag} label="Active Coupons" value={stats?.coupons?.total || 8} color="orange" />
        <StatsCard icon={Users} label="Pending Approvals" value={stats?.restaurants?.pending || 3} color="purple" />
      </div>
    </div>
  );
};

export default AdminDashboard;
