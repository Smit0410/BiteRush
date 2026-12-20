import { IndianRupee, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';

const RecentOrdersTable = ({ orders = [], role = 'admin', onOrderClick }) => {
  const navigate = useNavigate();

  const handleRowClick = (order) => {
    if (onOrderClick) {
      onOrderClick(order);
    } else if (order._id) {
      if (role === 'admin') navigate(`/admin/orders`);
      else if (role === 'restaurant_owner') navigate(`/restaurant/orders`);
      else navigate(`/track-order/${order._id}`);
    }
  };

  const getEntityName = (order) => {
    if (role === 'restaurant_owner') {
      return order.customer?.name || 'Customer';
    }
    return order.restaurant?.name || 'Restaurant';
  };

  const formatItems = (items = []) => {
    if (!items.length) return '—';
    const first = `${items[0].qty || 1}x ${items[0].name}`;
    const extra = items.length - 1;
    return extra > 0 ? `${first} + ${extra} more` : first;
  };

  const formatDate = (isoDate) => {
    if (!isoDate) return '—';
    return new Date(isoDate).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!orders || orders.length === 0) {
    return (
      <div className="card p-8 text-center text-gray-500 border border-gray-100 bg-white">
        <p className="text-sm font-medium">No recent orders found.</p>
      </div>
    );
  }

  return (
    <div className="card border border-gray-100 bg-white overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              <th className="py-3.5 px-4 sm:px-6">Order #</th>
              <th className="py-3.5 px-4 sm:px-6">{role === 'restaurant_owner' ? 'Customer' : 'Restaurant'}</th>
              <th className="py-3.5 px-4 sm:px-6">Items</th>
              <th className="py-3.5 px-4 sm:px-6">Total</th>
              <th className="py-3.5 px-4 sm:px-6">Status</th>
              <th className="py-3.5 px-4 sm:px-6">Date</th>
              <th className="py-3.5 px-4 sm:px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {orders.map((order) => {
              const orderId = order._id;
              const orderNumber = order.orderNumber || (orderId ? `#${orderId.slice(-6).toUpperCase()}` : '#000000');
              const total = order.totalAmount || order.total || 0;

              return (
                <tr
                  key={orderId || Math.random()}
                  onClick={() => handleRowClick(order)}
                  className="hover:bg-gray-50/80 transition-colors cursor-pointer group"
                >
                  <td className="py-3.5 px-4 sm:px-6 font-bold text-primary group-hover:text-secondary">
                    {orderNumber}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 font-medium text-gray-800">
                    {getEntityName(order)}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-gray-600 max-w-[200px] truncate">
                    {formatItems(order.items)}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 font-bold text-gray-900">
                    <span className="flex items-center">
                      <IndianRupee className="w-3.5 h-3.5" />
                      {total}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 sm:px-6">
                    <StatusBadge status={order.status || 'pending'} type="order" />
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-xs text-gray-500 whitespace-nowrap">
                    {formatDate(order.createdAt)}
                  </td>
                  <td className="py-3.5 px-4 sm:px-6 text-right">
                    <button
                      type="button"
                      className="p-1.5 rounded-lg text-gray-400 group-hover:text-secondary hover:bg-secondary/10 transition-colors"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RecentOrdersTable;
