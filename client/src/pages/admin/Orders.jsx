import { useState, useEffect } from 'react';
import orderService from '../../services/orderService';
import RecentOrdersTable from '../../components/dashboard/RecentOrdersTable';
import Spinner from '../../components/common/Spinner';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService.getAllOrders().then((res) => {
      const list = res?.data?.orders || res?.data || [];
      setOrders(Array.isArray(list) ? list : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">All Platform Orders</h1>
        <p className="text-sm text-gray-500 mt-0.5">Real-time order monitoring across all active Ahmedabad hubs</p>
      </div>

      {loading ? <Spinner /> : <RecentOrdersTable orders={orders} role="admin" />}
    </div>
  );
};

export default Orders;
