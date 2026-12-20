import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import orderService from '../../services/orderService';
import deliveryService from '../../services/deliveryService';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import { useToast } from '../../components/common/Toast';
import { Store, MapPin, Phone } from 'lucide-react';

const DeliveryDetail = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const { addToast } = useToast();
  const navigate = useNavigate();

  const loadOrder = async () => {
    try {
      const res = await orderService.getById(id);
      setOrder(res?.data || res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadOrder();
  }, [id]);

  const handleUpdateStatus = async (newStatus) => {
    setActionLoading(true);
    try {
      await deliveryService.updateStatus(id, newStatus);
      addToast(`Status updated to ${newStatus}`, 'success');
      loadOrder();
    } catch (err) {
      addToast(err?.message || 'Failed to update status', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <Spinner fullScreen />;
  if (!order) return <div className="text-center py-20">Order not found.</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="card p-6 border border-gray-100 bg-white space-y-6">
        <div className="flex justify-between items-center border-b border-gray-100 pb-4">
          <h1 className="text-xl font-black text-primary">Trip #{order._id?.slice(-6).toUpperCase()}</h1>
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-secondary/10 text-secondary">
            {order.status}
          </span>
        </div>

        <div className="space-y-4 text-sm">
          <div className="p-4 bg-gray-50 rounded-xl space-y-1">
            <div className="flex items-center gap-2 font-bold text-gray-800">
              <Store className="w-4 h-4 text-secondary" />
              <span>Pickup: {order.restaurant?.name}</span>
            </div>
            <p className="text-xs text-gray-500">{order.restaurant?.address?.line1}, {order.restaurant?.address?.area}</p>
          </div>

          <div className="p-4 bg-gray-50 rounded-xl space-y-1">
            <div className="flex items-center gap-2 font-bold text-gray-800">
              <MapPin className="w-4 h-4 text-secondary" />
              <span>Deliver To: {order.customer?.name}</span>
            </div>
            <p className="text-xs text-gray-500">{order.deliveryAddress?.line1}, {order.deliveryAddress?.area}</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="pt-4 border-t border-gray-100 flex flex-wrap gap-3">
          {order.status === 'ready' && (
            <Button onClick={() => handleUpdateStatus('picked_up')} loading={actionLoading} className="w-full">
              Mark Order Picked Up
            </Button>
          )}
          {order.status === 'picked_up' && (
            <Button onClick={() => handleUpdateStatus('on_the_way')} loading={actionLoading} className="w-full">
              Start Trip (On The Way)
            </Button>
          )}
          {order.status === 'on_the_way' && (
            <Button variant="success" onClick={() => handleUpdateStatus('delivered')} loading={actionLoading} className="w-full">
              Mark Order Delivered
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeliveryDetail;
