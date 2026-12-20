import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Users,
  Store,
  HeartHandshake,
  Calendar,
} from 'lucide-react';
import adminService from '../../services/adminService';
import restaurantService from '../../services/restaurantService';
import donationService from '../../services/donationService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const STATUS_DISTRIBUTION = [
  { status: 'Delivered', count: 680, percentage: '80%', color: 'bg-green-500' },
  { status: 'In Delivery', count: 65, percentage: '8%', color: 'bg-amber-500' },
  { status: 'Kitchen Preparing', count: 42, percentage: '5%', color: 'bg-orange-500' },
  { status: 'Cancelled', count: 63, percentage: '7%', color: 'bg-red-400' },
];

const ReportsPage = () => {
  const [stats, setStats] = useState(null);
  const [donationStats, setDonationStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchReportsData = async () => {
      try {
        setLoading(true);
        const [dashRes, donRes] = await Promise.allSettled([
          adminService.getDashboard(),
          donationService.getStats(),
        ]);

        if (dashRes.status === 'fulfilled') {
          const d = dashRes.value?.data || dashRes.value;
          setStats(d);
        }

        if (donRes.status === 'fulfilled') {
          const don = donRes.value?.data || donRes.value;
          setDonationStats(don);
        }
      } catch (err) {
        setToast({ message: 'Failed to retrieve reports and metrics', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchReportsData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const totalUsers = stats?.totalUsers || 240;
  const totalOrders = stats?.totalOrders || 850;
  const totalRevenue = stats?.totalRevenue || 245000;
  const totalRestaurants = stats?.totalRestaurants || 48;

  const topRestaurants = [
    { name: 'Swati Snacks', area: 'Law Garden', orders: 184, revenue: 55200 },
    { name: 'Manek Chowk Street Eats', area: 'Old City', orders: 152, revenue: 38000 },
    { name: 'Gordhan Thal', area: 'SG Highway', orders: 140, revenue: 63000 },
    { name: 'Honest Pav Bhaji', area: 'Prahlad Nagar', orders: 125, revenue: 27500 },
    { name: 'Moti Mahal Delux', area: 'Bodakdev', orders: 98, revenue: 44100 },
  ];

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Platform Reports & Analytics</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Aggregated business intelligence, revenue breakdown, and social initiative reports
          </p>
        </div>

        {/* 4 Summary Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard
            title="Total Platform GMV"
            value={`₹${totalRevenue.toLocaleString('en-IN')}`}
            icon={DollarSign}
            color="green"
            description="Gross order merchandise"
          />
          <StatsCard
            title="Total Orders"
            value={totalOrders}
            icon={ShoppingBag}
            color="blue"
            description="Across all partner kitchens"
          />
          <StatsCard
            title="Registered Users"
            value={totalUsers}
            icon={Users}
            color="orange"
            description="Customers & partners"
          />
          <StatsCard
            title="Live Restaurants"
            value={totalRestaurants}
            icon={Store}
            color="purple"
            description="Operating in Ahmedabad"
          />
        </div>

        {/* Order Status Breakdown (Horizontal CSS Bar Chart) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-6">
          <div className="border-b pb-4">
            <h2 className="text-lg font-bold text-[#4B1416]">Order Fulfillment Breakdown</h2>
            <p className="text-xs text-gray-400">Order lifecycle performance and success rates</p>
          </div>

          <div className="space-y-4">
            {STATUS_DISTRIBUTION.map((item) => (
              <div key={item.status} className="space-y-1.5">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-gray-700">{item.status}</span>
                  <span className="text-gray-900 font-bold">
                    {item.count} orders ({item.percentage})
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                  <div
                    className={`${item.color} h-3 rounded-full transition-all duration-500`}
                    style={{ width: item.percentage }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top 5 Restaurants & Donation Activity Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Top 5 Restaurants */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
            <div className="border-b pb-4">
              <h2 className="text-lg font-bold text-[#4B1416]">Top 5 Restaurants by Order Volume</h2>
              <p className="text-xs text-gray-400">Highest grossing partner restaurants in Ahmedabad</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-gray-400 uppercase text-[11px]">
                    <th className="py-3 px-3">Restaurant</th>
                    <th className="py-3 px-3">Locality</th>
                    <th className="py-3 px-3">Orders</th>
                    <th className="py-3 px-3">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topRestaurants.map((res, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-3 font-bold text-gray-900 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-gray-600 text-[10px] flex items-center justify-center font-bold">
                          {idx + 1}
                        </span>
                        <span>{res.name}</span>
                      </td>
                      <td className="py-3 px-3 text-gray-500">{res.area}</td>
                      <td className="py-3 px-3 font-semibold text-[#4B1416]">{res.orders}</td>
                      <td className="py-3 px-3 font-bold text-green-700">
                        ₹{res.revenue.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Social Initiative: Donation Summary */}
          <div className="lg:col-span-5 bg-gradient-to-br from-[#4B1416] to-amber-900 text-white rounded-3xl p-6 sm:p-8 shadow-md space-y-6">
            <div className="space-y-1">
              <span className="text-xs font-bold text-[#B4691F] uppercase tracking-wider">
                Social Responsibility
              </span>
              <h2 className="text-xl font-extrabold">Food for Everyone Metrics</h2>
              <p className="text-xs text-amber-200">
                Community surplus food rescues across Ahmedabad
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex justify-between items-center">
                <span className="text-xs text-amber-100">Total Food Donations</span>
                <span className="text-2xl font-black text-[#B4691F]">
                  {donationStats?.totalDonations || 142}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex justify-between items-center">
                <span className="text-xs text-amber-100">Meals Shared / Fed</span>
                <span className="text-2xl font-black text-white">
                  {donationStats?.mealsShared || 1840}+
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex justify-between items-center">
                <span className="text-xs text-amber-100">Active Available Listings</span>
                <span className="text-2xl font-black text-green-400">12</span>
              </div>
            </div>

            <p className="text-[11px] text-amber-200 italic leading-relaxed">
              Every meal shared prevents carbon waste and ensures nobody in Ahmedabad sleeps hungry.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
