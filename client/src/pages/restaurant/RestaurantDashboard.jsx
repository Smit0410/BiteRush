import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  DollarSign,
  ShoppingBag,
  Utensils,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ArrowRight,
  TrendingUp,
  Clock,
} from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import orderService from '../../services/orderService';
import dishService from '../../services/dishService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const RestaurantDashboard = () => {
  const navigate = useNavigate();

  const [restaurant, setRestaurant] = useState(null);
  const [incomingOrders, setIncomingOrders] = useState([]);
  const [completedOrders, setCompletedOrders] = useState([]);
  const [totalDishes, setTotalDishes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await restaurantService.getMyRestaurant();
      const rData = res?.data || res;
      setRestaurant(rData);

      if (rData?._id) {
        const [ordersRes, dishesRes] = await Promise.allSettled([
          orderService.getRestaurantOrders({ limit: 15 }),
          dishService.getByRestaurant(rData._id),
        ]);

        if (ordersRes.status === 'fulfilled') {
          const oData = ordersRes.value?.data || ordersRes.value;
          const orderList = oData?.orders || (Array.isArray(oData) ? oData : []);

          setIncomingOrders(orderList.filter((o) => o.status === 'pending'));
          setCompletedOrders(orderList.filter((o) => o.status === 'delivered').slice(0, 5));
        }

        if (dishesRes.status === 'fulfilled') {
          const dData = dishesRes.value?.data || dishesRes.value;
          setTotalDishes(Array.isArray(dData) ? dData.length : 0);
        }
      }
    } catch (err) {
      setToast({
        message: err?.message || 'Could not load restaurant profile. Please complete registration.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleOrderAction = async (orderId, newStatus) => {
    try {
      setActionLoading(true);
      await orderService.updateStatus(orderId, newStatus, `Restaurant marked order as ${newStatus}`);
      setToast({ message: `Order #${orderId.slice(-6)} marked as ${newStatus}`, type: 'success' });
      fetchDashboardData();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update order status', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  // Simulated metrics based on available orders
  const todayRevenue = completedOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const totalIncoming = incomingOrders.length;

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Welcome Greeting */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-[#B4691F] uppercase tracking-wider bg-orange-50 px-3 py-1 rounded-full border border-orange-100">
              Restaurant Partner Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4B1416] mt-2">
              Welcome back, {restaurant?.name || 'Restaurant Owner'}!
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              {restaurant?.address?.area || 'Ahmedabad'} • {restaurant?.isActive ? 'Kitchen is Open' : 'Kitchen is Closed'}
            </p>
          </div>

          <div className="flex gap-2">
            <Link
              to="/restaurant/dishes/add"
              className="bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow flex items-center gap-1.5 transition"
            >
              <Utensils className="w-4 h-4" /> Add Dish
            </Link>
            <Link
              to="/restaurant/profile"
              className="bg-slate-100 hover:bg-slate-200 text-gray-700 text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-1.5"
            >
              <Store className="w-4 h-4" /> Edit Profile
            </Link>
          </div>
        </div>

        {/* Approval Banner if not approved */}
        {restaurant && !restaurant.isApproved && (
          <div className="bg-amber-50 border-2 border-amber-300 p-5 rounded-2xl flex items-start gap-3 text-amber-900 shadow-sm">
            <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-sm">Restaurant Under Admin Verification</h3>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
                Your restaurant registration is currently pending review by BiteRush administrators. You can set up your dishes and menu while awaiting approval.
              </p>
            </div>
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard
            title="Today's Orders"
            value={totalIncoming + completedOrders.length}
            icon={ShoppingBag}
            color="blue"
            description="Incoming & completed today"
          />
          <StatsCard
            title="Today's Revenue"
            value={`₹${todayRevenue}`}
            icon={DollarSign}
            color="orange"
            description="Gross earnings today"
          />
          <StatsCard
            title="Pending Requests"
            value={totalIncoming}
            icon={Clock}
            color="red"
            description="Requires accept / reject"
          />
          <StatsCard
            title="Total Dishes"
            value={totalDishes}
            icon={Utensils}
            color="green"
            description="Active menu items"
          />
        </div>

        {/* Incoming Orders Section */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <h2 className="text-xl font-bold text-[#4B1416]">Incoming Orders</h2>
              <p className="text-xs text-gray-400">Accept orders promptly to initiate kitchen prep</p>
            </div>
            <Link
              to="/restaurant/orders"
              className="text-xs font-bold text-[#B4691F] hover:underline flex items-center gap-1"
            >
              All Orders <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {incomingOrders.length > 0 ? (
            <div className="space-y-3">
              {incomingOrders.map((order) => (
                <div
                  key={order._id}
                  className="p-4 rounded-2xl border-2 border-orange-100 bg-orange-50/20 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-[#4B1416]">
                        #{order.orderNumber || order._id?.slice(-6)}
                      </span>
                      <span className="text-xs bg-yellow-100 text-yellow-800 font-bold px-2 py-0.5 rounded-full">
                        Pending Confirmation
                      </span>
                    </div>
                    <p className="text-xs text-gray-600">
                      Customer: <strong>{order.customer?.name || 'Customer'}</strong> • {order.items?.length || 0} items
                    </p>
                    <p className="text-xs text-gray-500">
                      Items:{' '}
                      {order.items?.map((it) => `${it.qty || 1}x ${it.name || it.dish?.name}`).join(', ')}
                    </p>
                    <p className="text-xs font-bold text-[#4B1416]">Total: ₹{order.total}</p>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-auto">
                    <button
                      onClick={() => handleOrderAction(order._id, 'confirmed')}
                      disabled={actionLoading}
                      className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1 shadow-sm transition"
                    >
                      <CheckCircle className="w-4 h-4" /> Accept
                    </button>
                    <button
                      onClick={() => handleOrderAction(order._id, 'cancelled')}
                      disabled={actionLoading}
                      className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1 transition"
                    >
                      <XCircle className="w-4 h-4" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">
              No pending incoming orders at this moment.
            </p>
          )}
        </div>

        {/* Quick Action Navigation Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Link
            to="/restaurant/menu"
            className="p-4 rounded-2xl bg-white shadow-sm border border-slate-100 hover:border-[#4B1416] transition text-center font-bold text-xs sm:text-sm text-[#4B1416]"
          >
            Manage Menu
          </Link>
          <Link
            to="/restaurant/orders"
            className="p-4 rounded-2xl bg-white shadow-sm border border-slate-100 hover:border-[#4B1416] transition text-center font-bold text-xs sm:text-sm text-[#4B1416]"
          >
            Order Management
          </Link>
          <Link
            to="/restaurant/analytics"
            className="p-4 rounded-2xl bg-white shadow-sm border border-slate-100 hover:border-[#4B1416] transition text-center font-bold text-xs sm:text-sm text-[#4B1416]"
          >
            Kitchen Analytics
          </Link>
          <Link
            to="/restaurant/offers"
            className="p-4 rounded-2xl bg-white shadow-sm border border-slate-100 hover:border-[#4B1416] transition text-center font-bold text-xs sm:text-sm text-[#4B1416]"
          >
            Restaurant Coupons
          </Link>
        </div>

        {/* Recent Completed Orders Table */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
          <h2 className="text-xl font-bold text-[#4B1416]">Recent Delivered Orders</h2>
          {completedOrders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-3">Order #</th>
                    <th className="py-3 px-3">Customer</th>
                    <th className="py-3 px-3">Items</th>
                    <th className="py-3 px-3">Amount</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {completedOrders.map((ord) => (
                    <tr key={ord._id} className="hover:bg-slate-50 transition">
                      <td className="py-3 px-3 font-mono font-bold text-[#4B1416]">
                        #{ord.orderNumber || ord._id?.slice(-6)}
                      </td>
                      <td className="py-3 px-3 font-medium text-gray-800">
                        {ord.customer?.name || 'Customer'}
                      </td>
                      <td className="py-3 px-3 text-gray-500">
                        {ord.items?.length || 0} items
                      </td>
                      <td className="py-3 px-3 font-bold text-gray-900">₹{ord.total}</td>
                      <td className="py-3 px-3">
                        <span className="bg-green-50 text-green-700 px-2.5 py-0.5 rounded-full font-bold text-[10px]">
                          Delivered
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-4 text-center">
              Delivered orders will appear here once completed.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default RestaurantDashboard;
