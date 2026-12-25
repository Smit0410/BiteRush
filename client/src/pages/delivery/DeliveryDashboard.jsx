import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bike,
  Power,
  DollarSign,
  Package,
  Calendar,
  AlertTriangle,
  ArrowRight,
  Phone,
  MapPin,
  CheckCircle,
} from 'lucide-react';
import deliveryService from '../../services/deliveryService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const DeliveryDashboard = () => {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [earnings, setEarnings] = useState(null);
  const [activeDelivery, setActiveDelivery] = useState(null);
  const [recentDeliveries, setRecentDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [profRes, earnRes, assignedRes, histRes] = await Promise.allSettled([
        deliveryService.getProfile(),
        deliveryService.getEarnings(),
        deliveryService.getAssigned(),
        deliveryService.getHistory({ limit: 3 }),
      ]);

      if (profRes.status === 'fulfilled') {
        const p = profRes.value?.data || profRes.value;
        setProfile(p);
        setNeedsProfile(false);
      } else if (profRes.reason?.statusCode === 404 || profRes.reason?.status === 404) {
        setNeedsProfile(true);
      }

      if (earnRes.status === 'fulfilled') {
        const e = earnRes.value?.data || earnRes.value;
        setEarnings(e);
      }

      if (assignedRes.status === 'fulfilled') {
        const a = assignedRes.value?.data || assignedRes.value;
        const list = Array.isArray(a) ? a : [];
        setActiveDelivery(list[0] || null);
      }

      if (histRes.status === 'fulfilled') {
        const h = histRes.value?.data || histRes.value;
        setRecentDeliveries(h?.orders || (Array.isArray(h) ? h : []));
      }
    } catch (err) {
      setToast({ message: 'Failed to load delivery partner dashboard', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleToggleOnline = async () => {
    if (!profile) {
      setToast({ message: 'Add your vehicle details to finish setting up your rider account.', type: 'error' });
      navigate('/delivery/profile');
      return;
    }

    if (!profile.isApproved) {
      setToast({ message: 'Your account is pending admin verification.', type: 'error' });
      return;
    }

    try {
      setToggleLoading(true);
      const res = await deliveryService.toggleOnline();
      const nextStatus = !profile.isOnline;
      setProfile((prev) => ({ ...prev, isOnline: nextStatus }));
      setToast({
        message: `You are now ${nextStatus ? 'ONLINE and ready for orders' : 'OFFLINE'}`,
        type: nextStatus ? 'success' : 'info',
      });
    } catch (err) {
      setToast({ message: err?.message || 'Failed to toggle status', type: 'error' });
    } finally {
      setToggleLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId, status) => {
    try {
      await deliveryService.updateStatus(orderId, status);
      setToast({ message: `Delivery status updated to: ${status}`, type: 'success' });
      fetchDashboardData();
    } catch (err) {
      setToast({ message: err?.message || 'Status update failed', type: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const isOnline = profile?.isOnline;

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar with Online/Offline Big Switch */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <span className="text-xs font-bold text-[#B4691F] uppercase tracking-wider bg-orange-50 px-3 py-1 rounded-full">
              BiteRush Fleet Partner
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4B1416] mt-2">
              Welcome, {profile?.user?.name || 'Rider'}!
            </h1>
            <p className="text-xs text-gray-400">
              Vehicle: {profile?.vehicleType || 'Motorcycle'} • {profile?.vehicleNumber || 'Ahmedabad Fleet'}
            </p>
          </div>

          {/* Prominent Online/Offline Switch */}
          <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-2">
              <span
                className={`w-3.5 h-3.5 rounded-full ${
                  isOnline ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
                }`}
              />
              <span className="text-xs font-bold text-gray-700">
                {isOnline ? 'ONLINE (Ready)' : 'OFFLINE'}
              </span>
            </div>

            <button
              onClick={handleToggleOnline}
              disabled={toggleLoading}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all ${
                isOnline
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-slate-700 hover:bg-slate-800 text-white'
              }`}
            >
              <Power className="w-4 h-4" />
              <span>{isOnline ? 'Go Offline' : 'Go Online'}</span>
            </button>
          </div>
        </div>

        {/* Missing rider profile (legacy or half-finished registration) */}
        {needsProfile && (
          <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-3">
              <Bike className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
              <span>
                <strong>Your rider profile is incomplete.</strong> Add your vehicle type and plate
                number so an admin can verify you for deliveries.
              </span>
            </span>
            <Link
              to="/delivery/profile"
              className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-xl bg-[#4B1416] px-4 py-2 font-bold text-white transition hover:bg-[#6B1D1D]"
            >
              Complete profile <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Pending Approval Notice */}
        {profile && !profile.isApproved && (() => {
          const vStatus = profile.verificationStatus || 'pending';
          const notice = {
            under_review: {
              title: 'Verification Under Review:',
              text: 'Our admin team is reviewing your details and documents. You can go online and take deliveries as soon as approval is granted.',
              cls: 'bg-blue-50 border-blue-200 text-blue-900',
              iconCls: 'text-blue-600',
            },
            rejected: {
              title: 'Verification Rejected:',
              text: `${profile.rejectionReason ? `Reason: ${profile.rejectionReason}. ` : ''}Update your details or documents and submit again from your Rider Profile.`,
              cls: 'bg-red-50 border-red-200 text-red-900',
              iconCls: 'text-red-600',
            },
            resubmission_required: {
              title: 'Resubmission Required:',
              text: `${profile.rejectionReason ? `Reason: ${profile.rejectionReason}. ` : ''}Update your details or documents and submit again from your Rider Profile.`,
              cls: 'bg-orange-50 border-orange-200 text-orange-900',
              iconCls: 'text-orange-600',
            },
            pending: {
              title: 'Verification Pending:',
              text: 'Add your driving licence, address and documents, then submit for verification from your Rider Profile.',
              cls: 'bg-amber-50 border-amber-300 text-amber-900',
              iconCls: 'text-amber-600',
            },
          }[vStatus] || {
            title: 'Account Under Verification:',
            text: 'Our fleet admin team is reviewing your vehicle credentials. You will be able to switch online and take deliveries as soon as approval is granted.',
            cls: 'bg-amber-50 border-amber-300 text-amber-900',
            iconCls: 'text-amber-600',
          };
          return (
            <div className={`p-4 rounded-2xl border text-xs flex items-start gap-3 ${notice.cls}`}>
              <AlertTriangle className={`w-5 h-5 flex-shrink-0 ${notice.iconCls}`} />
              <span className="flex-1">
                <strong>{notice.title}</strong> {notice.text}
                <Link to="/delivery/profile" className="block mt-1 font-bold underline">
                  Go to Rider Profile
                </Link>
              </span>
            </div>
          );
        })()}

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <StatsCard
            title="Total Deliveries"
            value={earnings?.totalDeliveries || profile?.totalDeliveries || 0}
            icon={Package}
            color="blue"
            description="Completed trips"
          />
          <StatsCard
            title="Total Earnings"
            value={`₹${earnings?.totalEarnings || profile?.totalEarnings || 0}`}
            icon={DollarSign}
            color="green"
            description="₹40 per delivery fulfilled"
          />
          <StatsCard
            title="Today's Earnings"
            value={`₹${earnings?.todayEarnings || 0}`}
            icon={Calendar}
            color="orange"
            description={`${earnings?.todayDeliveries || 0} drops today`}
          />
        </div>

        {/* Active Delivery Card */}
        {activeDelivery ? (
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-[#B4691F] space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#B4691F] flex items-center justify-center font-bold">
                  <Bike className="w-7 h-7 animate-bounce" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-[#B4691F] uppercase tracking-wider">
                    Assigned Active Delivery
                  </span>
                  <h3 className="text-xl font-bold text-[#4B1416]">
                    Order #{activeDelivery.orderNumber || activeDelivery._id?.slice(-6)}
                  </h3>
                </div>
              </div>

              <span className="bg-orange-50 text-[#B4691F] border border-orange-200 px-3 py-1 rounded-full font-bold text-xs uppercase self-start sm:self-auto">
                Status: {activeDelivery.status.replace('_', ' ')}
              </span>
            </div>

            {/* Route Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Pickup Point */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  1. Pickup Restaurant
                </span>
                <h4 className="font-bold text-sm text-[#4B1416]">{activeDelivery.restaurant?.name}</h4>
                <p className="text-xs text-gray-600 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                  {activeDelivery.restaurant?.address?.line1 || activeDelivery.restaurant?.address?.area || 'Ahmedabad'}
                </p>
                {activeDelivery.restaurant?.phone && (
                  <a
                    href={`tel:${activeDelivery.restaurant.phone}`}
                    className="inline-flex items-center gap-1 text-xs text-[#4B1416] font-bold hover:underline pt-1"
                  >
                    <Phone className="w-3 h-3 text-green-600" /> Call Kitchen
                  </a>
                )}
              </div>

              {/* Delivery Dropoff */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  2. Dropoff Customer
                </span>
                <h4 className="font-bold text-sm text-[#4B1416]">{activeDelivery.customer?.name}</h4>
                <p className="text-xs text-gray-600 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                  {activeDelivery.deliveryAddress?.line1}, {activeDelivery.deliveryAddress?.area}
                </p>
                {activeDelivery.customer?.phone && (
                  <a
                    href={`tel:${activeDelivery.customer.phone}`}
                    className="inline-flex items-center gap-1 text-xs text-[#4B1416] font-bold hover:underline pt-1"
                  >
                    <Phone className="w-3 h-3 text-green-600" /> Call Customer
                  </a>
                )}
              </div>
            </div>

            {/* Status Update Buttons */}
            <div className="pt-2 flex flex-wrap gap-3 justify-end border-t border-slate-100">
              {activeDelivery.status === 'ready' && (
                <button
                  onClick={() => handleUpdateStatus(activeDelivery._id, 'picked_up')}
                  className="bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow transition"
                >
                  Mark Order Picked Up
                </button>
              )}

              {activeDelivery.status === 'picked_up' && (
                <button
                  onClick={() => handleUpdateStatus(activeDelivery._id, 'on_the_way')}
                  className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow transition"
                >
                  Start Delivery Trip (On the Way)
                </button>
              )}

              {activeDelivery.status === 'on_the_way' && (
                <button
                  onClick={() => handleUpdateStatus(activeDelivery._id, 'delivered')}
                  className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow transition flex items-center gap-1.5"
                >
                  <CheckCircle className="w-4 h-4" /> Mark as Delivered (+₹40)
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100 text-center space-y-3">
            <Bike className="w-12 h-12 text-gray-300 mx-auto" />
            <h3 className="font-bold text-base text-gray-800">No Active Delivery</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {isOnline
                ? 'You are Online! Stay nearby partner restaurants in Ahmedabad to receive instant drop assignments.'
                : 'Switch Online using the toggle switch above to begin receiving deliveries.'}
            </p>
          </div>
        )}

        {/* Quick Links & Recent Deliveries */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Quick Action Navigation */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-3">
            <h3 className="font-bold text-base text-[#4B1416] border-b pb-3">Fleet Shortcuts</h3>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/delivery/assigned"
                className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 font-bold text-xs text-[#4B1416] text-center transition"
              >
                Assigned Orders
              </Link>
              <Link
                to="/delivery/history"
                className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 font-bold text-xs text-[#4B1416] text-center transition"
              >
                Delivery History
              </Link>
              <Link
                to="/delivery/earnings"
                className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 font-bold text-xs text-[#4B1416] text-center transition"
              >
                Earnings Summary
              </Link>
              <Link
                to="/delivery/profile"
                className="p-4 rounded-2xl bg-slate-50 hover:bg-slate-100 font-bold text-xs text-[#4B1416] text-center transition"
              >
                Rider Profile
              </Link>
            </div>
          </div>

          {/* Recent Deliveries List */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-3">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-[#4B1416]">Recent Delivered Drops</h3>
              <Link to="/delivery/history" className="text-xs font-bold text-[#B4691F] hover:underline">
                View All
              </Link>
            </div>

            {recentDeliveries.length > 0 ? (
              <div className="divide-y divide-slate-100 space-y-2">
                {recentDeliveries.map((d) => (
                  <div key={d._id} className="pt-2 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-mono font-bold text-[#4B1416]">
                        #{d.orderNumber || d._id?.slice(-6)}
                      </span>
                      <p className="text-gray-400 text-[11px]">{d.restaurant?.name || 'Restaurant'}</p>
                    </div>
                    <span className="font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                      +₹40
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-400 py-4 text-center">No delivered orders yet today.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeliveryDashboard;
