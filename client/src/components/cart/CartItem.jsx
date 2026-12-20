import { useState } from 'react';
import { Plus, Minus, Trash2, IndianRupee } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import getImageUrl from '../../utils/imageUrl';

const CartItem = ({ item }) => {
  const { updateQty, removeFromCart } = useCart();
  const [loading, setLoading] = useState(false);

  const dishId = item.dish?._id || item.dish;
  const price = item.price || 0;
  const qty = item.qty || 1;
  const lineTotal = price * qty;
  const imageUrl = getImageUrl(item?.image);

  const handleIncrement = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await updateQty(dishId, qty + 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDecrement = async () => {
    if (loading) return;
    setLoading(true);
    try {
      if (qty <= 1) {
        await removeFromCart(dishId);
      } else {
        await updateQty(dishId, qty - 1);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await removeFromCart(dishId);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4 py-4 border-b border-gray-100 last:border-b-0">
      {/* Item info */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-14 h-14 rounded-xl bg-gray-100 shrink-0 overflow-hidden flex items-center justify-center">
          {imageUrl ? (
            <img src={imageUrl} alt={item.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-xs font-bold text-gray-400">Food</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold text-primary truncate">{item.name}</h4>
          <p className="text-xs text-gray-500 flex items-center mt-0.5">
            <IndianRupee className="w-3 h-3" />
            <span>{price} each</span>
          </p>
        </div>
      </div>

      {/* Quantity Controls */}
      <div className="flex items-center gap-3">
        <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
          <button
            type="button"
            onClick={handleDecrement}
            disabled={loading}
            className="p-1.5 text-gray-500 hover:text-secondary hover:bg-secondary/5 transition-colors disabled:opacity-40"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 text-xs font-bold min-w-[24px] text-center">{qty}</span>
          <button
            type="button"
            onClick={handleIncrement}
            disabled={loading}
            className="p-1.5 text-gray-500 hover:text-secondary hover:bg-secondary/5 transition-colors disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Line Total */}
        <div className="w-20 text-right font-bold text-sm text-primary flex items-center justify-end">
          <IndianRupee className="w-3.5 h-3.5" />
          <span>{lineTotal}</span>
        </div>

        {/* Delete button */}
        <button
          type="button"
          onClick={handleRemove}
          disabled={loading}
          className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
          title="Remove item"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default CartItem;
