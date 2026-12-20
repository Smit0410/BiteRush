import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowLeft, Trash2 } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import CartItem from '../../components/cart/CartItem';
import CartSummary from '../../components/cart/CartSummary';
import CouponApply from '../../components/cart/CouponApply';
import EmptyState from '../../components/common/EmptyState';
import Spinner from '../../components/common/Spinner';

const Cart = () => {
  const { cart, loading, clearCart } = useCart();
  const items = cart?.items || [];

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-3xl font-black text-primary">Your Cart</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {items.length > 0 ? `Ordering from ${cart?.restaurant?.name || 'Restaurant'}` : 'Your food basket is empty'}
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:text-red-700 p-2 rounded-xl hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Cart</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your Cart is Empty"
          message="Good food is always cooking! Explore authentic restaurants and add delicious items to your tray."
          actionLabel="Browse Restaurants"
          action={() => (window.location.href = '/restaurants')}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Items List */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6 border border-gray-100 bg-white divide-y divide-gray-100">
              {items.map((item) => (
                <CartItem key={item._id || item.dish?._id || item.dish} item={item} />
              ))}
            </div>

            <CouponApply />
          </div>

          {/* Right summary panel */}
          <div>
            <CartSummary />
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
