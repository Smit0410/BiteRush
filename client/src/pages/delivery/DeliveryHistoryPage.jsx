import React, { useState, useEffect, useCallback } from 'react';
import { Package, Calendar, IndianRupee, MapPin } from 'lucide-react';
import deliveryService from '../../services/deliveryService';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const DeliveryHistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      const res = await deliveryService.getHistory({ page, limit: 10 });
      const data = res?.data || res;

      const list = data?.orders || (Array.isArray(data) ? data : []);
      setHistory(list);
      setTotal(data?.total || list.length);
      setTotalPages(data?.pages || Math.ceil(list.length / 10) || 1);
    } catch (err) {
      setToast({ message: 'Failed to retrieve delivery history', type: 'error' });
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Delivery History</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Complete log of your fulfilled drops and earnings across Ahmedabad
          </p>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : history.length > 0 ? (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-gray-500 uppercase tracking-wider text-[11px]">
                      <th className="py-3.5 px-4">Order #</th>
                      <th className="py-3.5 px-4">Restaurant</th>
                      <th className="py-3.5 px-4">Delivery Address</th>
                      <th className="py-3.5 px-4">Earnings</th>
                      <th className="py-3.5 px-4">Delivered At</th>
                      <th className="py-3.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history.map((order) => (
                      <tr key={order._id} className="hover:bg-slate-50/60 transition">
                        <td className="py-4 px-4 font-mono font-bold text-[#4B1416]">
                          #{order.orderNumber || order._id?.slice(-6)}
                        </td>
                        <td className="py-4 px-4 font-semibold text-gray-800">
                          {order.restaurant?.name || 'Restaurant'}
                        </td>
                        <td className="py-4 px-4 text-gray-600 max-w-xs truncate">
                          {order.deliveryAddress?.area
                            ? `${order.deliveryAddress.line1}, ${order.deliveryAddress.area}`
                            : 'Ahmedabad'}
                        </td>
                        <td className="py-4 px-4 font-extrabold text-green-600">
                          +₹40
                        </td>
                        <td className="py-4 px-4 text-gray-500 text-xs">
                          {order.actualDeliveryTime
                            ? new Date(order.actualDeliveryTime).toLocaleString('en-IN', {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })
                            : new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-4 px-4">
                          <span className="bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-full font-bold text-[10px] uppercase">
                            Delivered
                          </span>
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
            icon={Package}
            title="No Delivery History"
            description="Your completed deliveries and payout logs will appear here once fulfilled."
          />
        )}
      </div>
    </div>
  );
};

export default DeliveryHistoryPage;
