import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  Eye,
  Filter,
  RefreshCw,
  MapPin,
  Phone,
  User,
  Store,
  Calendar,
} from 'lucide-react';
import orderService from '../../services/orderService';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const STATUS_FILTERS = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready', label: 'Ready' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'on_the_way', label: 'On The Way' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const ManageOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 12 };
      if (statusFilter) params.status = statusFilter;

      const res = await orderService.getAllOrders(params);
      const data = res?.data || res;

      const list = data?.orders || (Array.isArray(data) ? data : []);
      setOrders(list);
      setTotal(data?.total || list.length);
      setTotalPages(data?.pages || Math.ceil(list.length / 12) || 1);
    } catch (err) {
      setToast({ message: 'Failed to retrieve orders list', type: 'error' });
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'delivered':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'cancelled':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'on_the_way':
      case 'picked_up':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'preparing':
      case 'ready':
        return 'bg-orange-50 text-[#B4691F] border-orange-200';
      default:
        return 'bg-yellow-50 text-yellow-800 border-yellow-200';
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Manage All Orders</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Live audit trail of all orders, payments, and delivery statuses across Ahmedabad
            </p>
          </div>

          <button
            onClick={fetchOrders}
            className="self-start sm:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3.5 py-2 rounded-xl hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-500">Filter by Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs py-2 px-3 rounded-xl border border-gray-200 bg-white font-medium outline-none"
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          <span className="text-xs text-gray-400 whitespace-nowrap">Total: {total} Orders</span>
        </div>

        {/* Orders Table */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-gray-500 uppercase tracking-wider text-[11px]">
                      <th className="py-3.5 px-4">Order #</th>
                      <th className="py-3.5 px-4">Customer</th>
                      <th className="py-3.5 px-4">Restaurant</th>
                      <th className="py-3.5 px-4">Items</th>
                      <th className="py-3.5 px-4">Total</th>
                      <th className="py-3.5 px-4">Payment</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((ord) => (
                      <tr key={ord._id} className="hover:bg-slate-50/60 transition">
                        <td className="py-4 px-4 font-mono font-bold text-[#4B1416]">
                          #{ord.orderNumber || ord._id?.slice(-6)}
                        </td>
                        <td className="py-4 px-4 font-semibold text-gray-800">
                          {ord.customer?.name || 'Customer'}
                        </td>
                        <td className="py-4 px-4 text-gray-700">
                          {ord.restaurant?.name || 'Restaurant'}
                        </td>
                        <td className="py-4 px-4 text-gray-500 text-xs">
                          {ord.items?.length || 1} items
                        </td>
                        <td className="py-4 px-4 font-bold text-gray-900">
                          ₹{ord.total}
                        </td>
                        <td className="py-4 px-4 uppercase text-xs text-gray-600 font-semibold">
                          {ord.payment?.method || 'cod'}
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase border ${getStatusBadge(
                              ord.status
                            )}`}
                          >
                            {ord.status?.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-gray-400 text-xs">
                          {new Date(ord.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <button
                            onClick={() => setSelectedOrder(ord)}
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition"
                            title="View Full Order Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="pt-4 flex justify-center">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={(p) => setPage(p)}
                />
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            icon={ShoppingBag}
            title="No Orders Found"
            description="No orders match your chosen status filter."
          />
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <Modal
          isOpen={!!selectedOrder}
          onClose={() => setSelectedOrder(null)}
          title={`Order #${selectedOrder.orderNumber || selectedOrder._id?.slice(-8)}`}
        >
          <div className="space-y-4 pt-2 text-xs sm:text-sm">
            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-2xl border">
              <div>
                <span className="text-gray-400 text-[11px] uppercase font-bold block">Status</span>
                <span className="font-bold text-[#4B1416] uppercase tracking-wide">
                  {selectedOrder.status.replace('_', ' ')}
                </span>
              </div>
              <div className="text-right">
                <span className="text-gray-400 text-[11px] uppercase font-bold block">Total Amount</span>
                <span className="font-extrabold text-[#B4691F] text-base">₹{selectedOrder.total}</span>
              </div>
            </div>

            {/* Customer & Restaurant */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-2xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Customer</span>
                <p className="font-bold text-gray-800">{selectedOrder.customer?.name}</p>
                <p className="text-xs text-gray-500">{selectedOrder.customer?.phone}</p>
              </div>

              <div className="p-3 rounded-2xl border border-slate-100 space-y-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Restaurant</span>
                <p className="font-bold text-gray-800">{selectedOrder.restaurant?.name}</p>
                <p className="text-xs text-gray-500">{selectedOrder.restaurant?.address?.area}</p>
              </div>
            </div>

            {/* Delivery Address */}
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Delivery Address</span>
              <p className="text-gray-700">
                {selectedOrder.deliveryAddress?.line1}, {selectedOrder.deliveryAddress?.area},{' '}
                {selectedOrder.deliveryAddress?.city}
              </p>
            </div>

            {/* Items */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-gray-400 uppercase">Items Ordered</span>
              <div className="divide-y divide-slate-100 border rounded-2xl p-3 max-h-40 overflow-y-auto">
                {selectedOrder.items?.map((it, idx) => (
                  <div key={idx} className="py-1.5 flex justify-between text-xs">
                    <span>
                      {it.qty || 1}x {it.name || it.dish?.name}
                    </span>
                    <span className="font-bold">₹{((it.price || 0) * (it.qty || 1))}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t flex justify-end">
              <button
                onClick={() => setSelectedOrder(null)}
                className="bg-[#4B1416] text-white text-xs font-bold px-5 py-2 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ManageOrdersPage;
