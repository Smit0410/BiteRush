import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Award,
  Heart,
  ArrowRight,
  Clock,
  Bike,
  Utensils,
  HeartHandshake,
  ChevronRight,
  Flame,
  Gift,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import orderService from '../../services/orderService';
import userService from '../../services/userService';
import loyaltyService from '../../services/loyaltyService';
import StatsCard from '../../components/dashboard/StatsCard';
import OrderCard from '../../components/order/OrderCard';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';
import getImageUrl from '../../utils/imageUrl';

const CustomerDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [recentOrders, setRecentOrders] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [favourites, setFavourites] = useState([]);
  const [rewards, setRewards] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [ordersRes, favsRes, rewardsRes] = await Promise.allSettled([
          orderService.getMyOrders({ limit: 5 }),
          userService.getFavourites(),
          loyaltyService.getDashboard(),
        ]);

        if (rewardsRes.status === 'fulfilled') {
          setRewards(rewardsRes.value?.data || rewardsRes.value);
        }

        if (ordersRes.status === 'fulfilled') {
          const oData = ordersRes.value?.data || ordersRes.value;
          const list = oData?.orders || (Array.isArray(oData) ? oData : []);
          setRecentOrders(list);

          // Find active order if any (pending, confirmed, preparing, ready, picked_up, on_the_way)
          const activeStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'on_the_way'];
          const active = list.find((o) => activeStatuses.includes(o.status));
          setActiveOrder(active || null);
        }

        if (favsRes.status === 'fulfilled') {
          const fData = favsRes.value?.data || favsRes.value;
          setFavourites(Array.isArray(fData) ? fData : []);
        }
      } catch (err) {
        setToast({ message: 'Failed to load dashboard data', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getStatusProgress = (status) => {
    switch (status) {
      case 'pending':
        return 15;
      case 'confirmed':
        return 35;
      case 'preparing':
        return 60;
      case 'ready':
      case 'picked_up':
        return 80;
      case 'on_the_way':
        return 90;
      case 'delivered':
        return 100;
      default:
        return 20;
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending':
        return 'Order Received';
      case 'confirmed':
        return 'Confirmed by Restaurant';
      case 'preparing':
        return 'Kitchen is Preparing Food 👨‍🍳';
      case 'ready':
        return 'Food Ready for Pickup';
      case 'picked_up':
      case 'on_the_way':
        return 'On the Way with Delivery Partner 🛵';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Welcome Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-[#4B1416] via-[#6B1D1D] to-[#4B1416] text-white p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="text-xs uppercase font-bold tracking-wider text-[#B4691F] bg-[#B4691F]/20 px-3 py-1 rounded-full border border-[#B4691F]/30">
              Customer Hub
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              Welcome back, {user?.name || 'Foodie'}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-amber-100 max-w-xl">
              Track active deliveries, manage your addresses, and redeem BiteRush points on top restaurants.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md px-5 py-3.5 rounded-2xl border border-white/20">
            <div className="w-12 h-12 rounded-xl bg-[#B4691F] flex items-center justify-center text-white shadow-md">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-amber-200 uppercase font-semibold">Reward Points</p>
              <p className="text-2xl font-black text-white">{user?.rewardPoints || 0} pts</p>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <StatsCard
            title="Total Orders"
            value={recentOrders.length}
            icon={ShoppingBag}
            color="blue"
            description="Lifetime orders placed"
          />
          <StatsCard
            title="Reward Points"
            value={user?.rewardPoints || 0}
            icon={Award}
            color="orange"
            description="Redeemable on future checkout"
          />
          <StatsCard
            title="Favourites"
            value={favourites.length}
            icon={Heart}
            color="red"
            description="Saved Ahmedabad restaurants"
          />
        </div>

        {/* Streak + rewards summary */}
        {rewards?.streak && (
          <Link
            to="/rewards"
            className="group block bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-100 hover:border-[#B4691F] transition-all"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#B4691F] to-[#8E4E14] text-white flex items-center justify-center shadow-md">
                  <Flame className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#B4691F]">
                    BiteRush Rewards
                  </p>
                  <h3 className="text-xl font-extrabold text-[#4B1416] leading-tight">
                    {rewards.streak.currentStreak > 0
                      ? `${rewards.streak.currentStreak} Week Streak!`
                      : 'Start your weekly streak'}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {rewards.streak.cycleComplete
                      ? 'Cycle complete — keep ordering to start the next one'
                      : rewards.streak.currentStreak > 0
                      ? `One more week unlocks: ${rewards.streak.nextMilestone?.label || 'your next reward'}`
                      : `Order ₹${rewards.settings?.minOrderValue} or more to begin earning`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 sm:gap-6">
                <div className="text-center">
                  <p className="text-lg font-black text-[#4B1416]">{rewards.wallet?.balance || 0}</p>
                  <p className="text-[10px] uppercase font-bold text-gray-400">Points</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-black text-[#4B1416]">
                    {rewards.vouchers?.available?.length || 0}
                  </p>
                  <p className="text-[10px] uppercase font-bold text-gray-400">Vouchers</p>
                </div>
                <div className="flex-1 sm:w-32">
                  <div className="flex items-center justify-between text-[10px] font-bold text-gray-400 mb-1">
                    <span>Cycle</span>
                    <span className="text-[#B4691F]">{rewards.streak.weeksInCycle}/4</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#B4691F] rounded-full transition-all"
                      style={{ width: `${(rewards.streak.weeksInCycle / 4) * 100}%` }}
                    />
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-[#B4691F] transition" />
              </div>
            </div>
          </Link>
        )}

        {/* Active Order Card */}
        {activeOrder && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border-2 border-orange-200 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#B4691F] flex items-center justify-center font-bold">
                  <Bike className="w-6 h-6 animate-bounce" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#B4691F] uppercase tracking-wider">
                      Active Delivery
                    </span>
                    <span className="text-xs text-gray-400 font-mono">
                      #{activeOrder.orderNumber || activeOrder._id?.slice(-6)}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-[#4B1416]">
                    {activeOrder.restaurant?.name || 'Delicious Kitchen'}
                  </h3>
                </div>
              </div>

              <Link
                to={`/track-order/${activeOrder._id}`}
                className="bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow flex items-center gap-2 transition"
              >
                <span>Track Live Order</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Progress Bar */}
            <div className="mt-6 space-y-2">
              <div className="flex justify-between items-center text-xs font-semibold text-gray-700">
                <span className="flex items-center gap-1.5 text-[#4B1416]">
                  <Clock className="w-3.5 h-3.5 text-[#B4691F]" />
                  {getStatusLabel(activeOrder.status)}
                </span>
                <span className="text-[#B4691F] font-bold">
                  {getStatusProgress(activeOrder.status)}%
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-orange-400 to-[#B4691F] h-3 rounded-full transition-all duration-500"
                  style={{ width: `${getStatusProgress(activeOrder.status)}%` }}
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-1">
                Estimated arrival: 25-35 minutes from placement
              </p>
            </div>
          </div>
        )}

        {/* Quick Actions Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/restaurants"
            className="group bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:border-[#B4691F] transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#4B1416] flex items-center justify-center group-hover:bg-[#4B1416] group-hover:text-white transition">
                <Utensils className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#4B1416]">Browse Restaurants</h4>
                <p className="text-xs text-gray-400">Order your next meal</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#B4691F] transition" />
          </Link>

          <Link
            to="/food-for-everyone"
            className="group bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:border-[#B4691F] transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#B4691F] flex items-center justify-center group-hover:bg-[#B4691F] group-hover:text-white transition">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#4B1416]">Food for Everyone</h4>
                <p className="text-xs text-gray-400">Donate or claim meals</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#B4691F] transition" />
          </Link>

          <Link
            to="/my-orders"
            className="group bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:border-[#B4691F] transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center group-hover:bg-green-700 group-hover:text-white transition">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#4B1416]">My Orders</h4>
                <p className="text-xs text-gray-400">View previous receipts</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#B4691F] transition" />
          </Link>

          <Link
            to="/rewards"
            className="group bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:border-[#B4691F] transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center group-hover:bg-purple-700 group-hover:text-white transition">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#4B1416]">BiteRush Rewards</h4>
                <p className="text-xs text-gray-400">Streaks, points &amp; vouchers</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-[#B4691F] transition" />
          </Link>
        </div>

        {/* Recent Orders & Favourites Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Recent Orders */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#4B1416]">Recent Orders</h2>
                <p className="text-xs text-gray-400">Reorder or view past deliveries</p>
              </div>
              <Link
                to="/my-orders"
                className="text-xs font-bold text-[#B4691F] hover:text-[#8E4E14] flex items-center gap-1"
              >
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentOrders.length > 0 ? (
              <div className="space-y-4">
                {recentOrders.slice(0, 3).map((order) => (
                  <OrderCard key={order._id} order={order} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No orders yet"
                description="When you place orders, they will show up here."
                actionText="Explore Restaurants"
                onAction={() => navigate('/restaurants')}
              />
            )}
          </div>

          {/* Favourite Restaurants Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#4B1416]">Favourites</h2>
                <p className="text-xs text-gray-400">Quick reorder from saved spots</p>
              </div>
              <Link
                to="/favourites"
                className="text-xs font-bold text-[#B4691F] hover:text-[#8E4E14] flex items-center gap-1"
              >
                All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {favourites.length > 0 ? (
              <div className="space-y-3">
                {favourites.slice(0, 4).map((fav) => (
                  <div
                    key={fav._id}
                    onClick={() => navigate(`/restaurant/${fav._id}`)}
                    className="p-3.5 rounded-2xl bg-white border border-slate-100 shadow-sm hover:shadow-md cursor-pointer flex items-center gap-3 transition"
                  >
                    <div className="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden flex-shrink-0">
                      {getImageUrl(fav.logo) ? (
                        <img src={getImageUrl(fav.logo)} alt={fav.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center font-bold text-[#4B1416]">
                          {fav.name?.charAt(0) || 'R'}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-sm text-[#4B1416] truncate">{fav.name}</h4>
                      <p className="text-xs text-gray-400 truncate">
                        {Array.isArray(fav.cuisineType) ? fav.cuisineType.join(', ') : fav.cuisineType || 'Restaurant'}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white p-6 rounded-2xl border border-slate-100 text-center space-y-2">
                <Heart className="w-8 h-8 text-gray-300 mx-auto" />
                <p className="text-xs text-gray-500">No favorite restaurants saved yet.</p>
                <Link
                  to="/restaurants"
                  className="inline-block text-xs font-bold text-[#B4691F] hover:underline"
                >
                  Explore Restaurants
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerDashboard;
