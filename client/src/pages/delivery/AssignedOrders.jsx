import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, ArrowRight, Store, MapPin } from 'lucide-react';
import deliveryService from '../../services/deliveryService';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';

const AssignedOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadAssigned = async () => {
    try {
      const res = await deliveryService.getAssigned();
      const list = res?.data || res || [];
      setOrders(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAssigned();
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Assigned Trips</h1>
        <p className="text-sm text-gray-500 mt-0.5">Orders ready for pickup and delivery</p>
      </div>

      {loading ? (
        <Spinner />
      ) : orders.length === 0 ? (
        <div className="card p-12 text-center text-gray-500 bg-white">
          No pending orders assigned to you right now.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o._id || o.id} className="card p-6 border border-gray-100 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="font-extrabold text-primary text-base">#{o._id?.slice(-6).toUpperCase()}</span>
                <div className="flex items-center gap-2 text-xs text-gray-600 pt-1">
                  <Store className="w-4 h-4 text-secondary shrink-0" />
                  <span className="font-semibold">{o.restaurant?.name || 'Restaurant'}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <MapPin className="w-4 h-4 text-secondary shrink-0" />
                  <span>{o.deliveryAddress?.line1}, {o.deliveryAddress?.area}</span>
                </div>
              </div>

              <Button onClick={() => navigate(`/delivery/${o._id || o.id}`)} className="!text-xs">
                <span>View Details & Actions</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AssignedOrders;
