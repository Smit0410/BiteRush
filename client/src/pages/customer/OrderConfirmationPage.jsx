import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { CheckCircle, Clock, MapPin, ArrowRight, ShoppingBag, Utensils } from 'lucide-react';
import orderService from '../../services/orderService';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const OrderConfirmationPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!id || id === 'SUCCESS') {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const res = await orderService.getById(id);
        const data = res?.data || res;
        setOrder(data);
      } catch (err) {
        setToast({ message: 'Could not fetch order details', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const orderNum = order?.orderNumber || (id && id !== 'SUCCESS' ? id.slice(-8).toUpperCase() : '—');
  const estDeliveryTime = order?.restaurant?.deliveryTime || '30 - 40 Mins';

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-16 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-xl w-full bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-10 text-center space-y-6 sm:space-y-8">
        {/* Animated Green Checkmark */}
        <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-green-100 animate-ping opacity-50" />
          <div className="relative w-20 h-20 rounded-full bg-green-500 text-white flex items-center justify-center shadow-lg shadow-green-500/30">
            <CheckCircle className="w-12 h-12 stroke-[2.5]" />
          </div>
        </div>

        {/* Headings */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-green-700 bg-green-50 px-3 py-1 rounded-full border border-green-200">
            Payment & Order Confirmed
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4B1416]">
            Order Placed Successfully!
          </h1>
          <p className="text-sm text-gray-500">
            Order Reference:{' '}
            <span className="font-extrabold text-[#B4691F] font-mono text-base ml-1">
              #{orderNum}
            </span>
          </p>
        </div>

        {/* Estimated Time Card */}
        <div className="bg-slate-50 rounded-2xl p-4 flex flex-col sm:flex-row items-center sm:justify-around gap-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-orange-100 text-[#B4691F] flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div className="text-left">
              <p className="text-[11px] text-gray-400 font-semibold uppercase">Estimated Delivery</p>
              <p className="text-sm font-bold text-[#4B1416]">{estDeliveryTime}</p>
            </div>
          </div>

          <div className="hidden sm:block h-8 w-px bg-slate-200" />

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-amber-100 text-[#4B1416] flex items-center justify-center">
              <Utensils className="w-5 h-5" />
            </div>
            <div className="text-left min-w-0">
              <p className="text-[11px] text-gray-400 font-semibold uppercase">Restaurant</p>
              <p className="text-sm font-bold text-[#4B1416] truncate max-w-[160px] sm:max-w-[120px]">
                {order?.restaurant?.name || 'Ahmedabad Kitchen'}
              </p>
            </div>
          </div>
        </div>

        {/* Items Summary */}
        {order?.items && order.items.length > 0 && (
          <div className="text-left bg-slate-50/60 rounded-2xl p-4 border border-slate-100 space-y-2">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
              Order Items ({order.items.length})
            </h4>
            <div className="divide-y divide-slate-100 max-h-36 overflow-y-auto">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-1.5 flex justify-between text-xs">
                  <span className="text-gray-700">
                    {item.qty || item.quantity || 1}x {item.name || item.dish?.name}
                  </span>
                  <span className="font-bold text-gray-900">
                    ₹{((item.price || item.dish?.price || 0) * (item.qty || item.quantity || 1))}
                  </span>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t flex justify-between text-xs font-bold text-[#4B1416]">
              <span>Total Paid</span>
              <span>₹{order.total}</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {id && id !== 'SUCCESS' ? (
            <Link
              to={`/track-order/${id}`}
              className="flex-1 bg-[#4B1416] hover:bg-[#6B1D1D] text-white py-3.5 px-6 rounded-2xl font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition"
            >
              <span>Track Live Order</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <Link
              to="/my-orders"
              className="flex-1 bg-[#4B1416] hover:bg-[#6B1D1D] text-white py-3.5 px-6 rounded-2xl font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition"
            >
              <span>View My Orders</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}

          <Link
            to="/restaurants"
            className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 py-3.5 px-6 rounded-2xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;
