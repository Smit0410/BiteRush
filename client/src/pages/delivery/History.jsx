import { useState, useEffect } from 'react';
import deliveryService from '../../services/deliveryService';
import Spinner from '../../components/common/Spinner';

const History = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    deliveryService.getHistory().then((res) => {
      const list = res?.data?.orders || res?.data || [];
      setHistory(Array.isArray(list) ? list : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Delivery History</h1>
        <p className="text-sm text-gray-500 mt-0.5">Your past completed trips</p>
      </div>

      {loading ? (
        <Spinner />
      ) : history.length === 0 ? (
        <div className="card p-8 text-center text-gray-500 bg-white">No delivery history records found.</div>
      ) : (
        <div className="card border border-gray-100 bg-white divide-y divide-gray-100">
          {history.map((order) => (
            <div key={order._id || order.id} className="p-4 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-gray-800">Order #{order._id?.slice(-6).toUpperCase()}</h4>
                <p className="text-xs text-gray-500">{order.restaurant?.name} ➜ {order.deliveryAddress?.area}</p>
              </div>
              <span className="text-xs font-bold px-2 py-1 bg-green-100 text-green-700 rounded-md">
                Delivered
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default History;
