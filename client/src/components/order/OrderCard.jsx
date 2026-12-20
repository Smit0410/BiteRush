import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, Calendar, IndianRupee, ArrowRight, Ban } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import ConfirmDialog from '../common/ConfirmDialog';
import orderService from '../../services/orderService';
import { useToast } from '../common/Toast';
import getImageUrl from '../../utils/imageUrl';

const OrderCard = ({ order, onOrderUpdated }) => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const orderId = order?._id;
  const orderNumber = order?.orderNumber || (orderId ? `#${orderId.slice(-6).toUpperCase()}` : '#000000');
  const restaurant = order?.restaurant || {};
  const logoUrl = getImageUrl(restaurant?.logo);
  const items = order?.items || [];
  const status = order?.status || 'pending';
  const total = order?.totalAmount || order?.total || 0;
  const dateFormatted = order?.createdAt
    ? new Date(order.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  // Order is cancellable only when pending or confirmed
  const isCancellable = status === 'pending' || status === 'confirmed';

  const itemsSummary = () => {
    if (items.length === 0) return 'No items';
    const firstTwo = items.slice(0, 2).map((i) => `${i.qty}x ${i.name}`).join(', ');
    const remaining = items.length - 2;
    return remaining > 0 ? `${firstTwo} + ${remaining} more` : firstTwo;
  };

  const handleCancelOrder = async () => {
    setLoading(true);
    try {
      await orderService.cancel(orderId, 'Cancelled by customer');
      addToast('Order cancelled successfully', 'info');
      setCancelModalOpen(false);
      onOrderUpdated?.();
    } catch (err) {
      addToast(err?.message || 'Failed to cancel order', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-5 border border-gray-100 bg-white hover:shadow-md transition-shadow">
      {/* Header: Order Number, Date, Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-gray-100">
        <div>
          <span className="font-extrabold text-primary text-base">{orderNumber}</span>
          <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-0.5">
            <Calendar className="w-3.5 h-3.5 text-gray-400" />
            <span>{dateFormatted}</span>
          </div>
        </div>

        <StatusBadge status={status} type="order" />
      </div>

      {/* Restaurant and Items summary */}
      <div className="py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-gray-100 shrink-0 overflow-hidden flex items-center justify-center border border-gray-100">
            {logoUrl ? (
              <img src={logoUrl} alt={restaurant.name} className="w-full h-full object-cover" />
            ) : (
              <Store className="w-6 h-6 text-gray-400" />
            )}
          </div>
          <div className="min-w-0">
            <h4 className="font-bold text-sm text-primary truncate">{restaurant?.name || 'Restaurant'}</h4>
            <p className="text-xs text-gray-600 truncate mt-0.5">{itemsSummary()}</p>
          </div>
        </div>

        {/* Total Price */}
        <div className="text-right shrink-0">
          <p className="text-[11px] text-gray-400 font-medium">Total Amount</p>
          <div className="font-extrabold text-base text-primary flex items-center justify-end">
            <IndianRupee className="w-3.5 h-3.5" />
            <span>{total}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2.5">
        {isCancellable && (
          <button
            type="button"
            onClick={() => setCancelModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Cancel Order</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate(`/track-order/${orderId}`)}
          className="btn-primary !py-2 !px-4 !text-xs flex items-center gap-1.5"
        >
          <span>Track Order</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <ConfirmDialog
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        onConfirm={handleCancelOrder}
        title="Cancel Order"
        message="Are you sure you want to cancel this order? This action cannot be undone."
        confirmLabel="Yes, Cancel Order"
        variant="danger"
        loading={loading}
      />
    </div>
  );
};

export default OrderCard;
