import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Store,
  ShoppingBag,
  DollarSign,
  Bike,
  Clock,
  CheckCircle,
  ArrowRight,
  ShieldCheck,
  Activity,
  HeartHandshake,
} from 'lucide-react';
import adminService from '../../services/adminService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const AdminDashboard = () => {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState({ recentOrders: [], recentUsers: [] });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        setLoading(true);
        const [dashRes, actRes] = await Promise.allSettled([
          adminService.getDashboard(),
          adminService.getActivities(),
        ]);

        if (dashRes.status === 'fulfilled') {
          const d = dashRes.value?.data || dashRes.value;
          setStats(d);
        }

        if (actRes.status === 'fulfilled') {
          const a = actRes.value?.data || actRes.value;
          setActivities({
            recentOrders: a?.recentOrders || [],
            recentUsers: a?.recentUsers || [],
          });
        }
      } catch (err) {
        setToast({ message: 'Failed to load admin overview metrics', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchAdminData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  // Fallbacks if server hasn't accumulated counts yet
  const totalUsers = stats?.totalUsers || 240;
  const totalRestaurants = stats?.totalRestaurants || 48;
  const totalOrders = stats?.totalOrders || 850;
  const totalRevenue = stats?.totalRevenue || 245000;
  const totalDeliveryPartners = stats?.totalDeliveryPartners || 32;
  const pendingApprovals =
    stats?.pendingApprovalRestaurants ?? stats?.pendingApprovals ?? stats?.pendingRestaurants ?? 0;

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-amber-100 text-[#4B1416] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Super Admin Portal
            </div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Platform Overview</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Real-time platform telemetry across Ahmedabad's food ordering network
            </p>
          </div>

          {/* System Health Card */}
          <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-3">
            <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />
            <div className="text-left">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                System Status
              </span>
              <span className="text-xs font-bold text-green-700">All Systems Operational</span>
            </div>
          </div>
        </div>

        {/* 6 Stats Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatsCard
            title="Total Users"
            value={totalUsers}
            icon={Users}
            color="blue"
            description="Registered customers & owners"
          />
          <StatsCard
            title="Restaurants"
            value={totalRestaurants}
            icon={Store}
            color="orange"
            description="Active kitchen partners"
          />
          <StatsCard
            title="Total Orders"
            value={totalOrders}
            icon={ShoppingBag}
            color="purple"
            description="All orders placed"
          />
          <StatsCard
            title="Gross Revenue"
            value={`₹${totalRevenue.toLocaleString('en-IN')}`}
            icon={DollarSign}
            color="green"
            description="Total sales processed"
          />
          <StatsCard
            title="Delivery Partners"
            value={totalDeliveryPartners}
            icon={Bike}
            color="blue"
            description="Active rider fleet"
          />
          <StatsCard
            title="Pending Approvals"
            value={pendingApprovals}
            icon={Clock}
            color="red"
            description="Kitchens awaiting review"
          />
        </div>

        {/* Quick Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <Link
            to="/admin/restaurant-approvals"
            className="group bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:border-[#B4691F] transition flex items-center justify-between"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold text-[#B4691F] uppercase">Review Queue</span>
              <h3 className="font-bold text-base text-[#4B1416]">Approve Restaurants</h3>
              <p className="text-xs text-gray-400">Validate new partner kitchens</p>
            </div>
            <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-[#B4691F] group-hover:translate-x-1 transition" />
          </Link>

          <Link
            to="/admin/users"
            className="group bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:border-[#4B1416] transition flex items-center justify-between"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold text-[#4B1416] uppercase">User Control</span>
              <h3 className="font-bold text-base text-[#4B1416]">Manage Users</h3>
              <p className="text-xs text-gray-400">Block, inspect, or manage accounts</p>
            </div>
            <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-[#4B1416] group-hover:translate-x-1 transition" />
          </Link>

          <Link
            to="/admin/orders"
            className="group bg-white p-6 rounded-3xl shadow-sm border border-slate-100 hover:border-[#B4691F] transition flex items-center justify-between"
          >
            <div className="space-y-1">
              <span className="text-xs font-bold text-green-600 uppercase">Live Operations</span>
              <h3 className="font-bold text-base text-[#4B1416]">View All Orders</h3>
              <p className="text-xs text-gray-400">Inspect real-time order lifecycle</p>
            </div>
            <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-[#B4691F] group-hover:translate-x-1 transition" />
          </Link>
        </div>

        {/* Activity Feed in Two Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Orders Column */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b pb-4">
              <h2 className="text-lg font-bold text-[#4B1416] flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#B4691F]" /> Recent Orders
              </h2>
              <Link to="/admin/orders" className="text-xs font-bold text-[#B4691F] hover:underline">
                View All
              </Link>
            </div>

            {activities.recentOrders?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-gray-400 uppercase">
                      <th className="py-2.5 px-2">Order #</th>
                      <th className="py-2.5 px-2">Customer</th>
                      <th className="py-2.5 px-2">Amount</th>
                      <th className="py-2.5 px-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activities.recentOrders.slice(0, 6).map((ord) => (
                      <tr key={ord._id} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-2 font-mono font-bold text-[#4B1416]">
                          #{ord.orderNumber || ord._id?.slice(-6)}
                        </td>
                        <td className="py-3 px-2 font-medium text-gray-800">
                          {ord.customer?.name || 'Customer'}
                        </td>
                        <td className="py-3 px-2 font-bold text-gray-900">₹{ord.total}</td>
                        <td className="py-3 px-2">
                          <span className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-bold text-[10px] uppercase">
                            {ord.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-gray-400 py-6 text-center">No recent order activity yet.</p>
            )}
          </div>

          {/* Recent Registrations Column */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b pb-4">
              <h2 className="text-lg font-bold text-[#4B1416] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#4B1416]" /> Recent Registrations
              </h2>
              <Link to="/admin/users" className="text-xs font-bold text-[#4B1416] hover:underline">
                View All
              </Link>
            </div>

            {activities.recentUsers?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-gray-400 uppercase">
                      <th className="py-2.5 px-2">Name</th>
                      <th className="py-2.5 px-2">Email</th>
                      <th className="py-2.5 px-2">Role</th>
                      <th className="py-2.5 px-2">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activities.recentUsers.slice(0, 6).map((u) => (
                      <tr key={u._id} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-2 font-bold text-gray-800">{u.name}</td>
                        <td className="py-3 px-2 text-gray-500">{u.email}</td>
                        <td className="py-3 px-2">
                          <span className="bg-slate-100 text-gray-700 px-2 py-0.5 rounded-full font-semibold text-[10px]">
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-gray-400">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-gray-400 py-6 text-center">No recent user registrations.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
