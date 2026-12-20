import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import orderService from '../../services/orderService';
import OrderTimeline from '../../components/order/OrderTimeline';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/common/StatusBadge';
import { MapPin, Phone, Store, IndianRupee, ArrowLeft } from 'lucide-react';

const TrackOrder = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await orderService.getById(id);
        setOrder(res?.data || res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchOrder();
  }, [id]);

  if (loading) return <Spinner fullScreen />;
  if (!order) return <div className="text-center py-20">Order not found.</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Link to="/my-orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-secondary">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to My Orders</span>
      </Link>

      <div className="card p-6 border border-gray-100 bg-white space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div>
            <h1 className="text-2xl font-black text-primary">
              Order #{order._id?.slice(-6).toUpperCase()}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Placed on {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString()}
            </p>
          </div>
          <StatusBadge status={order.status} type="order" />
        </div>

        {/* Timeline */}
        <div className="py-2">
          <OrderTimeline currentStatus={order.status} statusHistory={order.statusHistory} />
        </div>

        {/* Details row: Restaurant & Delivery address */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-100 text-sm">
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-2">
            <div className="flex items-center gap-2 font-bold text-gray-800">
              <Store className="w-4 h-4 text-secondary" />
              <span>{order.restaurant?.name || 'Restaurant'}</span>
            </div>
            <p className="text-xs text-gray-500">{order.restaurant?.address?.area || 'Ahmedabad'}</p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-2">
            <div className="flex items-center gap-2 font-bold text-gray-800">
              <MapPin className="w-4 h-4 text-secondary" />
              <span>Delivery Address</span>
            </div>
            <p className="text-xs text-gray-500">
              {order.deliveryAddress?.line1}, {order.deliveryAddress?.area}, {order.deliveryAddress?.city}
            </p>
          </div>
        </div>

        {/* Order Items & Total */}
        <div className="pt-4 border-t border-gray-100">
          <h3 className="font-bold text-sm text-primary mb-3">Order Items</h3>
          <div className="space-y-2">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center text-xs text-gray-600">
                <span>{item.qty}x {item.name}</span>
                <span className="font-semibold text-gray-900 flex items-center">
                  <IndianRupee className="w-3 h-3" />
                  {item.price * item.qty}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 mt-4 border-t border-gray-100 flex justify-between items-center text-sm font-bold text-primary">
            <span>Total Paid</span>
            <span className="text-base flex items-center">
              <IndianRupee className="w-4 h-4" />
              {order.totalAmount || order.total}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrackOrder;
