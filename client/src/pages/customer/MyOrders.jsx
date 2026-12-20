import { useState, useEffect } from 'react';
import orderService from '../../services/orderService';
import OrderCard from '../../components/order/OrderCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { ShoppingBag } from 'lucide-react';

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      const res = await orderService.getMyOrders();
      const list = res?.data?.orders || res?.data || res || [];
      setOrders(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">My Orders</h1>
        <p className="text-sm text-gray-500 mt-0.5">Track your past and live deliveries</p>
      </div>

      {loading ? (
        <Spinner />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders yet"
          message="You haven't placed any food orders yet. Ready for your first delicious meal?"
          actionLabel="Explore Restaurants"
          action={() => (window.location.href = '/restaurants')}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard key={order._id || order.id} order={order} onOrderUpdated={fetchOrders} />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyOrders;
