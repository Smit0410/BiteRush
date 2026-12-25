import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Percent,
  Calendar,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import orderService from '../../services/orderService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const RestaurantAnalyticsPage = () => {
  const [restaurant, setRestaurant] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchAnalyticsData = async () => {
      try {
        setLoading(true);
        setError(null);

        const rRes = await restaurantService.getMyRestaurant();
        const r = rRes?.data || rRes;
        if (!r?._id) throw new Error('Restaurant profile not found');
        if (cancelled) return;
        setRestaurant(r);

        const [anRes, ordRes] = await Promise.allSettled([
          restaurantService.getAnalytics(r._id),
          orderService.getRestaurantOrders({ limit: 10 }),
        ]);

        if (cancelled) return;

        if (anRes.status !== 'fulfilled') {
          throw new Error(anRes.reason?.message || 'Failed to load restaurant analytics');
        }

        const anData = anRes.value?.data || anRes.value;
        if (!anData) throw new Error('Analytics data is unavailable');
        setAnalytics(anData);

        if (ordRes.status === 'fulfilled') {
          const ordData = ordRes.value?.data || ordRes.value;
          const list = ordData?.orders || (Array.isArray(ordData) ? ordData : []);
          setRecentOrders(list);
        } else {
          setRecentOrders([]);
        }
      } catch (err) {
        if (cancelled) return;
        const message = err?.message || 'Failed to load restaurant analytics';
        setError(message);
        setToast({ message, type: 'error' });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAnalyticsData();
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
          <h1 className="text-xl font-bold text-[#4B1416]">Could not load analytics</h1>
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

  const totalRevenue = analytics?.totalRevenue ?? 0;
  const totalOrders = analytics?.totalOrders ?? 0;
  const avgOrderValue = analytics?.avgOrderValue ?? 0;
  const completionRate = analytics?.completionRate ?? 0;
  const topDishes = Array.isArray(analytics?.topDishes) ? analytics.topDishes : [];
  const weeklyData = Array.isArray(analytics?.weeklyData) ? analytics.weeklyData : [];

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Kitchen Performance & Analytics</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Revenue statistics and top ordered dishes for {restaurant?.name || 'your restaurant'}
          </p>
        </div>

        {/* 4 Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard
            title="Total Revenue"
            value={`₹${Number(totalRevenue || 0).toLocaleString('en-IN')}`}
            icon={DollarSign}
            color="green"
            description="Last 7 days earnings"
          />
          <StatsCard
            title="Total Orders"
            value={totalOrders}
            icon={ShoppingBag}
            color="blue"
            description="Delivered orders"
          />
          <StatsCard
            title="Avg. Order Value"
            value={`₹${Number(avgOrderValue || 0).toFixed(2)}`}
            icon={TrendingUp}
            color="orange"
            description="Per customer receipt"
          />
          <StatsCard
            title="Order Completion"
            value={`${completionRate}%`}
            icon={Percent}
            color="purple"
            description="Delivered vs all orders"
          />
        </div>

        {/* Charts & Top Dishes Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: CSS Bar Chart */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#4B1416]">Weekly Sales Trend</h2>
                <p className="text-xs text-gray-400">Daily revenue distribution in Ahmedabad</p>
              </div>
              <span className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Past 7 Days
              </span>
            </div>

            {weeklyData.length > 0 && totalOrders > 0 ? (
              <div className="h-64 pt-6 flex items-end justify-between gap-2 sm:gap-4 px-2">
                {weeklyData.map((d) => (
                  <div key={d.day} className="flex-1 flex flex-col items-center h-full justify-end group">
                    <span className="text-[10px] font-bold text-gray-500 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      ₹{Number(d.revenue || 0).toLocaleString('en-IN')}
                    </span>
                    <div className="w-full max-w-[36px] bg-slate-100 rounded-t-xl h-full flex items-end overflow-hidden">
                      <div
                        className="w-full bg-gradient-to-t from-[#4B1416] to-amber-600 rounded-t-xl transition-all duration-500 group-hover:from-orange-500 group-hover:to-[#B4691F]"
                        style={{ height: d.height || '0%' }}
                      />
                    </div>
                    <span className="text-xs font-bold text-gray-600 mt-2">{d.day}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-xs text-gray-400">
                No delivered orders in the last 7 days.
              </div>
            )}
          </div>

          {/* Right: Top 5 Dishes */}
          <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-4">
            <div className="border-b pb-4">
              <h2 className="text-lg font-bold text-[#4B1416]">Top 5 Most Popular Dishes</h2>
              <p className="text-xs text-gray-400">Your highest selling culinary delights</p>
            </div>

            {topDishes.length > 0 ? (
              <div className="divide-y divide-slate-100 space-y-1">
                {topDishes.map((dish, idx) => (
                  <div key={dish._id || idx} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-orange-100 text-[#B4691F] font-black text-xs flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs sm:text-sm text-gray-900 break-words">{dish._id}</h4>
                        <p className="text-[11px] text-gray-400">{dish.totalOrdered} orders placed</p>
                      </div>
                    </div>

                    <span className="font-extrabold text-xs text-[#4B1416] shrink-0">
                      ₹{Number(dish.revenue || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-gray-400">
                No delivered orders yet. Top dishes will appear here.
              </div>
            )}
          </div>
        </div>

        {/* Recent Orders Table */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
          <h2 className="text-lg font-bold text-[#4B1416]">Recent Order Receipts</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-3">Order Number</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Items</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.length > 0 ? (
                  recentOrders.map((ord) => (
                    <tr key={ord._id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-3 font-mono font-bold text-[#4B1416]">
                        #{ord.orderNumber || ord._id?.slice(-6)}
                      </td>
                      <td className="py-3 px-3 font-medium text-gray-800">
                        {ord.customer?.name || 'Customer'}
                      </td>
                      <td className="py-3 px-3 text-gray-500">
                        {ord.items?.length || 1} items
                      </td>
                      <td className="py-3 px-3 uppercase text-gray-600">
                        {ord.payment?.method || 'cod'}
                      </td>
                      <td className="py-3 px-3 font-bold text-gray-900">₹{ord.total}</td>
                      <td className="py-3 px-3 text-gray-400">
                        {new Date(ord.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="py-10 text-center text-gray-400">
                      No recent orders yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RestaurantAnalyticsPage;
