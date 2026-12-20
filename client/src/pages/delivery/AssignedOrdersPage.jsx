import React, { useState, useEffect } from 'react';
import {
  Bike,
  Store,
  User,
  MapPin,
  Phone,
  CheckCircle,
  Clock,
  ArrowRight,
  Package,
} from 'lucide-react';
import deliveryService from '../../services/deliveryService';
import OrderTimeline from '../../components/order/OrderTimeline';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const AssignedOrdersPage = () => {
  const [assignedOrders, setAssignedOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchAssigned = async () => {
    try {
      setLoading(true);
      const res = await deliveryService.getAssigned();
      const data = res?.data || res;
      setAssignedOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setToast({ message: 'Failed to fetch assigned delivery orders', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssigned();
  }, []);

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      setActionLoading(true);
      await deliveryService.updateStatus(orderId, newStatus);
      setToast({
        message: `Order status updated to: ${newStatus.replace('_', ' ')}`,
        type: 'success',
      });
      fetchAssigned();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update status', type: 'error' });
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

  const currentOrder = assignedOrders[0];

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Assigned Delivery</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Current pickup and drop route assigned to your vehicle
          </p>
        </div>

        {currentOrder ? (
          <div className="space-y-6">
            {/* Main Order Card */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                    Order Reference
                  </span>
                  <h3 className="font-mono text-2xl font-black text-[#4B1416]">
                    #{currentOrder.orderNumber || currentOrder._id?.slice(-8)}
                  </h3>
                </div>

                <div className="text-right">
                  <span className="text-[11px] text-gray-400 font-semibold uppercase block">Payout</span>
                  <span className="text-xl font-black text-green-600">₹40 Fixed</span>
                </div>
              </div>

              {/* Status Action Buttons */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-gray-500 font-medium">Current Status:</span>
                  <p className="font-bold text-sm text-[#4B1416] uppercase tracking-wide">
                    {currentOrder.status.replace('_', ' ')}
                  </p>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  {currentOrder.status === 'ready' && (
                    <button
                      onClick={() => handleUpdateStatus(currentOrder._id, 'picked_up')}
                      disabled={actionLoading}
                      className="w-full sm:w-auto bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs font-bold px-6 py-3 rounded-xl shadow transition"
                    >
                      {actionLoading ? 'Updating...' : 'Mark Picked Up'}
                    </button>
                  )}

                  {currentOrder.status === 'picked_up' && (
                    <button
                      onClick={() => handleUpdateStatus(currentOrder._id, 'on_the_way')}
                      disabled={actionLoading}
                      className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-6 py-3 rounded-xl shadow transition"
                    >
                      {actionLoading ? 'Updating...' : 'On The Way (Start Trip)'}
                    </button>
                  )}

                  {currentOrder.status === 'on_the_way' && (
                    <button
                      onClick={() => handleUpdateStatus(currentOrder._id, 'delivered')}
                      disabled={actionLoading}
                      className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-6 py-3 rounded-xl shadow transition flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>{actionLoading ? 'Updating...' : 'Mark Delivered (+₹40)'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Restaurant & Customer Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Restaurant */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#B4691F] uppercase tracking-wider">
                    <Store className="w-4 h-4" /> 1. Pickup Restaurant
                  </div>

                  <div>
                    <h4 className="font-bold text-base text-[#4B1416]">
                      {currentOrder.restaurant?.name || 'Restaurant Kitchen'}
                    </h4>
                    <p className="text-xs text-gray-600 mt-1 flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                      <span>
                        {currentOrder.restaurant?.address?.line1 || currentOrder.restaurant?.address?.area || 'Ahmedabad, Gujarat'}
                      </span>
                    </p>
                  </div>

                  {currentOrder.restaurant?.phone && (
                    <a
                      href={`tel:${currentOrder.restaurant.phone}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-green-700 bg-green-50 px-3 py-1.5 rounded-lg border border-green-200 hover:bg-green-100 transition"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call Restaurant
                    </a>
                  )}

                  {/* Items to pick up */}
                  <div className="pt-2 border-t text-xs">
                    <p className="font-bold text-gray-700 mb-1">Items to Pick Up:</p>
                    <ul className="list-disc list-inside text-gray-600 space-y-0.5">
                      {currentOrder.items?.map((it, idx) => (
                        <li key={idx}>
                          {it.qty || 1}x {it.name || it.dish?.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Customer */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-600 uppercase tracking-wider">
                    <User className="w-4 h-4" /> 2. Delivery Customer
                  </div>

                  <div>
                    <h4 className="font-bold text-base text-[#4B1416]">
                      {currentOrder.customer?.name || 'Customer'}
                    </h4>
                    <p className="text-xs text-gray-600 mt-1 flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 mt-0.5 flex-shrink-0" />
                      <span>
                        {currentOrder.deliveryAddress?.line1}, {currentOrder.deliveryAddress?.area},{' '}
                        {currentOrder.deliveryAddress?.city || 'Ahmedabad'}
                      </span>
                    </p>
                  </div>

                  {currentOrder.customer?.phone && (
                    <a
                      href={`tel:${currentOrder.customer.phone}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-green-700 bg-green-50 px-3 py-1.5 rounded-lg border border-green-200 hover:bg-green-100 transition"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call Customer
                    </a>
                  )}

                  {currentOrder.deliveryNotes && (
                    <div className="pt-2 border-t text-xs text-amber-900 bg-amber-50 p-2 rounded-lg">
                      <strong>Customer Note:</strong> {currentOrder.deliveryNotes}
                    </div>
                  )}
                </div>
              </div>

              {/* Order Timeline */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="font-bold text-sm text-[#4B1416] mb-4">Delivery Progression</h4>
                <OrderTimeline order={currentOrder} />
              </div>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={Bike}
            title="No Active Orders Assigned"
            description="You currently have no active deliveries. Make sure you are ONLINE on the dashboard to receive incoming delivery requests."
          />
        )}
      </div>
    </div>
  );
};

export default AssignedOrdersPage;
