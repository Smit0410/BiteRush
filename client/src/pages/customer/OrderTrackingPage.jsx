import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Phone,
  Bike,
  Store,
  MapPin,
  Clock,
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  HelpCircle,
} from 'lucide-react';
import orderService from '../../services/orderService';
import OrderTimeline from '../../components/order/OrderTimeline';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';
import getImageUrl from '../../utils/imageUrl';
import { formatDeliveryTime } from '../../utils/deliveryTime';

const STATUS_MESSAGES = {
  pending: {
    title: 'Order Received!',
    subtitle: 'Sending details to the restaurant kitchen...',
    badgeColor: 'bg-yellow-50 text-yellow-800 border-yellow-200',
  },
  confirmed: {
    title: 'Order Confirmed! 👍',
    subtitle: 'The kitchen has accepted your meal request.',
    badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  preparing: {
    title: 'Your Food is Being Prepared 👨‍🍳',
    subtitle: 'The chef is cooking your dishes with fresh ingredients.',
    badgeColor: 'bg-orange-50 text-[#B4691F] border-orange-200',
  },
  ready: {
    title: 'Food is Packed & Ready! 📦',
    subtitle: 'Waiting for delivery partner pickup at the restaurant.',
    badgeColor: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  picked_up: {
    title: 'Picked Up by Delivery Partner 🛵',
    subtitle: 'Your rider is leaving the restaurant towards your location.',
    badgeColor: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  on_the_way: {
    title: 'On the Way! 🛵💨',
    subtitle: 'Your food is zooming through Ahmedabad straight to you!',
    badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  delivered: {
    title: 'Delivered! Bon Appétit! 😋',
    subtitle: 'Order completed. Enjoy your hot and tasty food!',
    badgeColor: 'bg-green-50 text-green-800 border-green-200',
  },
  cancelled: {
    title: 'Order Cancelled',
    subtitle: 'This order was cancelled.',
    badgeColor: 'bg-red-50 text-red-800 border-red-200',
  },
};

const OrderTrackingPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchOrder = async (isPolling = false) => {
    try {
      if (!isPolling) setLoading(true);
      const res = await orderService.getById(id);
      const data = res?.data || res;
      setOrder(data);
    } catch (err) {
      if (!isPolling) {
        setToast({ message: 'Failed to retrieve order tracking info', type: 'error' });
      }
    } finally {
      if (!isPolling) setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder(false);

    // Poll every 15s with cleanup so the timeline follows the backend status
    const interval = setInterval(() => {
      fetchOrder(true);
    }, 15000);

    // Refresh immediately when the customer returns to the tab
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') fetchOrder(true);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [id]);

  const handleCancelOrder = async () => {
    try {
      setCancelling(true);
      await orderService.cancel(id, 'Cancelled by customer via tracking page');
      setToast({ message: 'Order has been cancelled successfully', type: 'success' });
      setCancelModalOpen(false);
      fetchOrder(false);
    } catch (err) {
      setToast({ message: err?.message || 'Failed to cancel order', type: 'error' });
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center p-4">
        <EmptyState
          title="Order Not Found"
          description="We couldn't locate this order in our records."
          actionText="My Orders"
          onAction={() => navigate('/my-orders')}
        />
      </div>
    );
  }

  const statusInfo = STATUS_MESSAGES[order.status] || {
    title: `Order Status: ${order.status}`,
    subtitle: 'Tracking live progress...',
    badgeColor: 'bg-slate-100 text-gray-800',
  };

  const isCancellable = ['pending', 'confirmed'].includes(order.status);
  const partnerUser = order.deliveryPartner?.user || order.deliveryPartner;
  const restaurantLogoUrl = getImageUrl(order.restaurant?.logo);

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Cancel Confirmation Dialog */}
      <ConfirmDialog
        isOpen={cancelModalOpen}
        title="Cancel This Order?"
        message="Are you sure you want to cancel your order? This action cannot be reversed."
        confirmText={cancelling ? 'Cancelling...' : 'Yes, Cancel Order'}
        cancelText="Keep Order"
        onConfirm={handleCancelOrder}
        onCancel={() => setCancelModalOpen(false)}
      />

      <div className="max-w-5xl mx-auto space-y-6">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <Link
            to="/my-orders"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to My Orders
          </Link>
          <span className="text-xs text-gray-400 font-mono">
            Order #{order.orderNumber || order._id?.slice(-8)}
          </span>
        </div>

        {/* Live Status Hero Banner */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <span
              className={`inline-block text-xs font-bold px-3 py-1 rounded-full border mb-2 ${statusInfo.badgeColor}`}
            >
              Live Tracking
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4B1416]">{statusInfo.title}</h1>
            <p className="text-xs sm:text-sm text-gray-500">{statusInfo.subtitle}</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs text-gray-400 font-medium block">Estimated Arrival</span>
              <span className="text-xl font-black text-[#B4691F]">
                {formatDeliveryTime(order.restaurant?.deliveryTime)}
              </span>
            </div>

            {isCancellable && (
              <button
                onClick={() => setCancelModalOpen(true)}
                className="bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold px-4 py-2.5 rounded-xl border border-red-200 transition"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>

        {/* Timeline Component (Prominent) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-[#4B1416] mb-6">Delivery Timeline</h2>
          <OrderTimeline currentStatus={order.status} statusHistory={order.statusHistory} order={order} />
        </div>

        {/* Info Cards Grid: Delivery Partner & Restaurant */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Delivery Partner Info */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
              <Bike className="w-4 h-4 text-[#B4691F]" /> Delivery Fleet Partner
            </div>

            {order.deliveryPartner ? (
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-orange-100 text-[#B4691F] flex items-center justify-center font-bold text-lg">
                    {partnerUser?.name?.charAt(0) || 'D'}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#4B1416]">
                      {partnerUser?.name || 'Assigned Partner'}
                    </h4>
                    <p className="text-xs text-gray-400">
                      Vehicle: {order.deliveryPartner?.vehicleType || 'Motorcycle'} ({order.deliveryPartner?.vehicleNumber || 'GJ-01'})
                    </p>
                  </div>
                </div>

                {partnerUser?.phone && (
                  <a
                    href={`tel:${partnerUser.phone}`}
                    className="w-10 h-10 rounded-xl bg-green-50 hover:bg-green-100 text-green-700 flex items-center justify-center transition shadow-sm"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}
              </div>
            ) : (
              <p className="text-xs text-gray-400 py-3">
                A delivery partner will be automatically assigned once the restaurant marks your food ready.
              </p>
            )}
          </div>

          {/* Restaurant Info */}
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
              <Store className="w-4 h-4 text-[#4B1416]" /> Restaurant Kitchen
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-[#4B1416] flex items-center justify-center font-bold text-lg overflow-hidden">
                  {restaurantLogoUrl ? (
                    <img src={restaurantLogoUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    order.restaurant?.name?.charAt(0) || 'R'
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#4B1416]">{order.restaurant?.name}</h4>
                  <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" />
                    {order.restaurant?.address?.area || 'Ahmedabad'}
                  </p>
                </div>
              </div>

              {order.restaurant?.phone && (
                <a
                  href={`tel:${order.restaurant.phone}`}
                  className="w-10 h-10 rounded-xl bg-amber-50 hover:bg-amber-100 text-[#4B1416] flex items-center justify-center transition shadow-sm"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Order Items & Breakdown */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
          <h2 className="text-lg font-bold text-[#4B1416] border-b pb-3">Ordered Items</h2>

          <div className="divide-y divide-slate-100">
            {order.items?.map((item, idx) => (
              <div key={idx} className="py-2.5 flex justify-between items-center text-xs sm:text-sm">
                <div>
                  <span className="font-bold text-gray-900">{item.qty || item.quantity || 1}x </span>
                  <span className="text-gray-700">{item.name || item.dish?.name}</span>
                </div>
                <span className="font-bold text-gray-900">
                  ₹{((item.price || item.dish?.price || 0) * (item.qty || item.quantity || 1))}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t space-y-1.5 text-xs text-gray-500">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{order.subtotal}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-green-600 font-semibold">
                <span>Coupon Discount ({order.coupon?.code || 'PROMO'})</span>
                <span>-₹{order.discount}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>₹{order.deliveryFee ?? 0}</span>
            </div>
            <div className="pt-2 border-t flex justify-between text-sm sm:text-base font-extrabold text-[#4B1416]">
              <span>Total Paid</span>
              <span>₹{order.total}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderTrackingPage;
