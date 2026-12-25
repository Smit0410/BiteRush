import { useState } from 'react';
import { Plus, Minus, Flame, IndianRupee } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import getImageUrl from '../../utils/imageUrl';

const DishCard = ({ dish, onConflict }) => {
  const { cart, addToCart, updateQty, removeFromCart } = useCart();
  const [loading, setLoading] = useState(false);

  const id = dish?._id || dish?.id;
  const isVeg = dish?.isVeg ?? true;

  const itemInCart = cart?.items?.find((i) => (i.dish?._id || i.dish) === id);
  const qty = itemInCart?.qty || 0;

  const handleAdd = async (e) => {
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      const result = await addToCart(id, 1);
      if (result?.conflict && onConflict) {
        onConflict(result.message);
      }
    } catch (err) {
      if (onConflict) onConflict(err?.message || 'Could not add this dish to your cart');
      else console.error('Error adding to cart:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleIncrement = async (e) => {
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      await updateQty(id, qty + 1);
    } catch (err) {
      console.error('Error updating cart qty:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDecrement = async (e) => {
    e.stopPropagation();
    if (loading) return;
    setLoading(true);
    try {
      if (qty <= 1) {
        await removeFromCart(id);
      } else {
        await updateQty(id, qty - 1);
      }
    } catch (err) {
      console.error('Error decreasing cart qty:', err);
    } finally {
      setLoading(false);
    }
  };

  const spiceLevel = dish?.spiceLevel || 'medium';
  const spiceCount = spiceLevel === 'spicy' ? 3 : spiceLevel === 'medium' ? 2 : 1;
  const imageUrl = getImageUrl(dish?.image);

  return (
    <div className="card p-4 border-[#E4CFA6] flex gap-4 items-center justify-between hover:shadow-lg transition-all duration-300">
      {/* Left Details */}
      <div className="flex-1 min-w-0 pr-2">
        {/* Veg/Non-Veg & Spice badges */}
        <div className="flex items-center gap-2 mb-2">
          <div
            className={`w-4 h-4 border-2 rounded-sm flex items-center justify-center ${
              isVeg ? 'border-[#1F5137]' : 'border-[#7A1414]'
            }`}
            title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
          >
            <div className={`w-2 h-2 rounded-full ${isVeg ? 'bg-[#1F5137]' : 'bg-[#7A1414]'}`} />
          </div>

          {dish?.isPopular && (
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7E4A1B] bg-gold/20 border border-gold/50 px-1.5 py-0.5 rounded">
              Bestseller
            </span>
          )}

          {/* Spice indicator */}
          {dish?.spiceLevel && (
            <div
              className="flex items-center text-xs text-secondary font-semibold"
              title={`Spice: ${spiceLevel}`}
            >
              {Array.from({ length: spiceCount }).map((_, i) => (
                <Flame key={i} className="w-3.5 h-3.5 fill-current" />
              ))}
            </div>
          )}
        </div>

        {/* Dish Name */}
        <h4 className="font-display text-base text-primary truncate">{dish?.name}</h4>

        {/* Price row */}
        <div className="flex items-center gap-2 mt-1">
          <div className="flex items-center font-bold text-base text-primary">
            <IndianRupee className="w-3.5 h-3.5" />
            <span>{dish?.discountedPrice || dish?.price}</span>
          </div>

          {dish?.discountedPrice && dish.discountedPrice < dish.price && (
            <div className="flex items-center text-xs text-ink-soft/60 line-through">
              <IndianRupee className="w-3 h-3" />
              <span>{dish.price}</span>
            </div>
          )}
        </div>

        {/* Description */}
        <p className="text-xs text-ink-soft mt-2 line-clamp-2 leading-relaxed">
          {dish?.description || 'Deliciously prepared with fresh local ingredients.'}
        </p>
      </div>

      {/* Right side: Image and Add/Qty Button */}
      <div className="relative shrink-0 flex flex-col items-center">
        <div className="w-28 h-28 rounded-xl bg-cream-deep overflow-hidden ring-1 ring-gold/40 shadow-sm">
          {imageUrl ? (
            <img src={imageUrl} alt={dish.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-ink-soft/70 p-2 text-center">
              {dish?.name || 'Dish'}
            </div>
          )}
        </div>

        {/* Floating Add or Qty Selector button */}
        <div className="absolute -bottom-3">
          {qty > 0 ? (
            <div className="flex items-center bg-cream-card border border-secondary shadow-md rounded-lg overflow-hidden font-bold text-xs text-primary">
              <button
                type="button"
                onClick={handleDecrement}
                disabled={loading}
                className="p-2 px-2.5 text-secondary hover:bg-secondary/10 transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 min-w-[20px] text-center">{qty}</span>
              <button
                type="button"
                onClick={handleIncrement}
                disabled={loading}
                className="p-2 px-2.5 text-secondary hover:bg-secondary/10 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              disabled={loading || dish?.isAvailable === false}
              className="bg-cream-card border border-secondary text-secondary hover:bg-secondary hover:text-[#FFF8EA] font-bold text-xs px-5 py-1.5 rounded-lg shadow-sm transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Adding...' : dish?.isAvailable === false ? 'Out of Stock' : 'ADD'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DishCard;
