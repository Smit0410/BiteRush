import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShoppingBag, RefreshCw, Filter } from 'lucide-react';
import orderService from '../../services/orderService';
import OrderCard from '../../components/order/OrderCard';
import Pagination from '../../components/common/Pagination';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Toast from '../../components/common/Toast';

const STATUS_TABS = [
  { id: 'all', label: 'All Orders' },
  { id: 'active', label: 'Active', statuses: ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'on_the_way'] },
  { id: 'completed', label: 'Completed', statuses: ['delivered'] },
  { id: 'cancelled', label: 'Cancelled', statuses: ['cancelled'] },
];

const MyOrdersPage = () => {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('all');
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (activeTab === 'completed') {
        params.status = 'delivered';
      } else if (activeTab === 'cancelled') {
        params.status = 'cancelled';
      }

      const res = await orderService.getMyOrders(params);
      const data = res?.data || res;

      let list = data?.orders || (Array.isArray(data) ? data : []);

      // If active tab selected, filter client-side if server returns all or multiple
      if (activeTab === 'active') {
        const activeStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'on_the_way'];
        list = list.filter((o) => activeStatuses.includes(o.status));
      }

      setOrders(list);
      setTotal(data?.total || list.length);
      setTotalPages(data?.pages || Math.ceil(list.length / 10) || 1);
    } catch (err) {
      setToast({ message: err?.message || 'Failed to load your orders', type: 'error' });
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [page, activeTab]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">My Orders</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Track current food deliveries and review past orders in Ahmedabad
            </p>
          </div>

          <button
            onClick={fetchOrders}
            className="self-start sm:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-white border border-gray-200 px-3 py-2 rounded-xl hover:bg-slate-50 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Orders
          </button>
        </div>

        {/* Status Filter Tabs */}
        <div className="bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100 flex overflow-x-auto gap-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-[#4B1416] text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders Content */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : orders.length > 0 ? (
          <div className="space-y-4">
            {orders.map((order) => (
              <OrderCard key={order._id} order={order} />
            ))}

            {totalPages > 1 && (
              <div className="pt-6 flex justify-center">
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
            title={
              activeTab === 'active'
                ? 'No Active Orders'
                : activeTab === 'completed'
                ? 'No Past Completed Orders'
                : activeTab === 'cancelled'
                ? 'No Cancelled Orders'
                : 'No Orders Found'
            }
            description={
              activeTab === 'all'
                ? "You haven't placed any orders yet. Discover delicious kitchens near you!"
                : `There are currently no orders in the ${activeTab} category.`
            }
            actionText="Explore Restaurants"
            onAction={() => navigate('/restaurants')}
          />
        )}
      </div>
    </div>
  );
};

export default MyOrdersPage;
