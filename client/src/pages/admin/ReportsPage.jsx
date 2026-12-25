import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  ShoppingBag,
  Users,
  Store,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import adminService from '../../services/adminService';
import donationService from '../../services/donationService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const ReportsPage = () => {
  const [stats, setStats] = useState(null);
  const [donationStats, setDonationStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchReportsData = async () => {
      try {
        setLoading(true);
        setError(null);
        const [dashRes, donRes] = await Promise.allSettled([
          adminService.getDashboard(),
          donationService.getStats(),
        ]);

        if (cancelled) return;

        if (dashRes.status !== 'fulfilled' || donRes.status !== 'fulfilled') {
          throw new Error('Failed to retrieve reports and metrics');
        }

        const dashData = dashRes.value?.data || dashRes.value;
        const donData = donRes.value?.data || donRes.value;
        if (!dashData) throw new Error('Reports data is unavailable');

        setStats(dashData);
        setDonationStats(donData || null);
      } catch (err) {
        if (cancelled) return;
        const message = err?.message || 'Failed to retrieve reports and metrics';
        setError(message);
        setToast({ message, type: 'error' });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchReportsData();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-sm p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto" />
          <h1 className="text-xl font-bold text-[#4B1416]">Could not load reports</h1>
          <p className="text-sm text-gray-500">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4B1416] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#6B1D1D] transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Try Again
          </button>
        </div>
      </div>
    );
  }

  const totalUsers = stats?.totalUsers ?? 0;
  const totalOrders = stats?.totalOrders ?? 0;
  const totalRevenue = stats?.totalRevenue ?? 0;
  const totalRestaurants = stats?.totalRestaurants ?? 0;
  const orderStatusBreakdown = Array.isArray(stats?.orderStatusBreakdown)
    ? stats.orderStatusBreakdown
    : [];
  const topRestaurants = Array.isArray(stats?.topRestaurants) ? stats.topRestaurants : [];
  const donationTotal = donationStats?.totalDonations ?? donationStats?.total ?? 0;
  const mealsShared = donationStats?.mealsShared ?? 0;
  const availableListings = donationStats?.available ?? 0;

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

          {totalOrders > 0 && orderStatusBreakdown.length > 0 ? (
            <div className="space-y-4">
              {orderStatusBreakdown.map((item) => {
                const percentage = Math.min(100, Math.max(0, Number(item.percentage) || 0));
                return (
                  <div key={item.status} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs font-semibold">
                      <span className="text-gray-700">{item.status}</span>
                      <span className="text-gray-900 font-bold">
                        {item.count} orders ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                      <div
                        className={`${item.color || 'bg-slate-400'} h-3 rounded-full transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center text-xs text-gray-400">
              No orders yet. Fulfillment breakdown will appear after the first order.
            </div>
          )}
        </div>

        {/* Top 5 Restaurants & Donation Activity Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Top 5 Restaurants */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
            <div className="border-b pb-4">
              <h2 className="text-lg font-bold text-[#4B1416]">Top 5 Restaurants by Order Volume</h2>
              <p className="text-xs text-gray-400">Highest grossing partner restaurants in Ahmedabad</p>
            </div>

            {topRestaurants.length > 0 ? (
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
                      <tr key={`${res.name}-${idx}`} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-3 font-bold text-gray-900">
                          <span className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-slate-100 text-gray-600 text-[10px] flex items-center justify-center font-bold shrink-0">
                              {idx + 1}
                            </span>
                            <span>{res.name}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-gray-500">{res.area || '—'}</td>
                        <td className="py-3 px-3 font-semibold text-[#4B1416]">{res.orders ?? 0}</td>
                        <td className="py-3 px-3 font-bold text-green-700">
                          ₹{Number(res.revenue || 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-10 text-center text-xs text-gray-400">
                No restaurant order data yet.
              </div>
            )}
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
                <span className="text-2xl font-black text-[#B4691F]">{donationTotal}</span>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex justify-between items-center">
                <span className="text-xs text-amber-100">Meals Shared / Fed</span>
                <span className="text-2xl font-black text-white">{mealsShared}</span>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 flex justify-between items-center">
                <span className="text-xs text-amber-100">Active Available Listings</span>
                <span className="text-2xl font-black text-green-400">{availableListings}</span>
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
