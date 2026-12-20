import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  Clock,
  CheckCircle,
  XCircle,
  Play,
  Check,
  RefreshCw,
  Phone,
  User,
  AlertCircle,
} from 'lucide-react';
import orderService from '../../services/orderService';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const TABS = [
  { id: 'incoming', label: 'Incoming', statuses: ['pending'] },
  { id: 'preparing', label: 'Preparing', statuses: ['confirmed', 'preparing'] },
  { id: 'ready', label: 'Ready for Pickup', statuses: ['ready', 'picked_up', 'on_the_way'] },
  { id: 'completed', label: 'Completed', statuses: ['delivered'] },
  { id: 'cancelled', label: 'Cancelled', statuses: ['cancelled'] },
];

const RestaurantOrdersPage = () => {
  const [activeTab, setActiveTab] = useState('incoming');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchOrders = useCallback(async (isPolling = false) => {
    try {
      if (!isPolling) setLoading(true);
      const res = await orderService.getRestaurantOrders();
      const data = res?.data || res;
      const list = data?.orders || (Array.isArray(data) ? data : []);
      setOrders(list);
    } catch (err) {
      if (!isPolling) {
        setToast({ message: 'Failed to load restaurant orders', type: 'error' });
      }
    } finally {
      if (!isPolling) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders(false);

    // Auto-refresh every 30s
    const interval = setInterval(() => {
      fetchOrders(true);
    }, 30000);

    return () => clearInterval(interval);
  }, [fetchOrders]);

  const handleUpdateStatus = async (orderId, newStatus, note = '') => {
    try {
      setActionLoading(true);
      await orderService.updateStatus(orderId, newStatus, note);
      setToast({ message: `Order status updated to ${newStatus}`, type: 'success' });
      fetchOrders(false);
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update order status', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const currentTabDef = TABS.find((t) => t.id === activeTab);
  const filteredOrders = orders.filter((o) => currentTabDef?.statuses.includes(o.status));

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Restaurant Orders</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Live kitchen order management with 30s real-time synchronization
            </p>
          </div>

          <button
            onClick={() => fetchOrders(false)}
            className="self-start sm:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3 py-2 rounded-xl hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Now
          </button>
        </div>

        {/* Status Filter Tabs */}
        <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100 flex overflow-x-auto gap-1">
          {TABS.map((tab) => {
            const count = orders.filter((o) => tab.statuses.includes(o.status)).length;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center justify-center gap-2 ${
                  isSelected ? 'bg-[#4B1416] text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-gray-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : filteredOrders.length > 0 ? (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div
                key={order._id}
                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 space-y-4 hover:shadow-md transition"
              >
                {/* Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-base text-[#4B1416]">
                      #{order.orderNumber || order._id?.slice(-8)}
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-500">
                      Payment:{' '}
                      <strong className="text-[#4B1416] uppercase">
                        {order.payment?.method || 'COD'} ({order.payment?.status || 'pending'})
                      </strong>
                    </span>
                    <span className="text-base font-extrabold text-[#B4691F]">
                      ₹{order.total}
                    </span>
                  </div>
                </div>

                {/* Customer & Items Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left: Customer Info */}
                  <div className="space-y-2 text-xs text-gray-600">
                    <div className="flex items-center gap-2 font-semibold text-gray-800">
                      <User className="w-4 h-4 text-gray-400" />
                      <span>{order.customer?.name || 'Customer'}</span>
                      {order.customer?.phone && (
                        <a
                          href={`tel:${order.customer.phone}`}
                          className="text-[#B4691F] underline ml-1"
                        >
                          ({order.customer.phone})
                        </a>
                      )}
                    </div>

                    {order.restaurantNotes && (
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                        <strong>Chef Notes:</strong> {order.restaurantNotes}
                      </div>
                    )}
                  </div>

                  {/* Right: Items Ordered */}
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 space-y-1.5">
                    <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                      Items Ordered ({order.items?.length || 0})
                    </h4>
                    {order.items?.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-xs">
                        <span className="text-gray-800 font-medium">
                          {it.qty || it.quantity || 1}x {it.name || it.dish?.name}
                        </span>
                        <span className="font-bold text-gray-700">
                          ₹{((it.price || it.dish?.price || 0) * (it.qty || it.quantity || 1))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons Row */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-gray-400">
                    Current Status:{' '}
                    <span className="font-bold text-[#4B1416] uppercase tracking-wide">
                      {order.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Incoming (pending) -> Accept / Reject */}
                    {order.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleUpdateStatus(order._id, 'confirmed', 'Kitchen accepted order')}
                          disabled={actionLoading}
                          className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1 shadow-sm transition"
                        >
                          <CheckCircle className="w-4 h-4" /> Accept Order
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(order._id, 'cancelled', 'Rejected by kitchen')}
                          disabled={actionLoading}
                          className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1 transition"
                        >
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      </>
                    )}

                    {/* Confirmed -> Start Preparing */}
                    {order.status === 'confirmed' && (
                      <button
                        onClick={() => handleUpdateStatus(order._id, 'preparing', 'Kitchen started preparing')}
                        disabled={actionLoading}
                        className="bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs font-bold px-5 py-2 rounded-xl flex items-center gap-1.5 shadow transition"
                      >
                        <Play className="w-4 h-4 text-[#B4691F]" /> Start Preparing
                      </button>
                    )}

                    {/* Preparing -> Mark Ready */}
                    {order.status === 'preparing' && (
                      <button
                        onClick={() => handleUpdateStatus(order._id, 'ready', 'Order ready for delivery pickup')}
                        disabled={actionLoading}
                        className="bg-[#B4691F] hover:bg-[#8E4E14] text-white text-xs font-bold px-5 py-2 rounded-xl flex items-center gap-1.5 shadow transition"
                      >
                        <Check className="w-4 h-4" /> Mark Food Ready
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ShoppingBag}
            title={`No ${activeTab} orders`}
            description={`Orders with status "${activeTab}" will be listed here in real-time.`}
          />
        )}
      </div>
    </div>
  );
};

export default RestaurantOrdersPage;
