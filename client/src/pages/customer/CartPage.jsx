import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Trash2, Store, ShieldCheck, Tag } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import CartItem from '../../components/cart/CartItem';
import CartSummary from '../../components/cart/CartSummary';
import CouponApply from '../../components/cart/CouponApply';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const CartPage = () => {
  const navigate = useNavigate();
  const cartContext = useCart() || {};

  const {
    items = [],
    restaurant = null,
    subtotal = 0,
    deliveryFee = 40,
    discount = 0,
    total = 0,
    coupon = null,
    updateQuantity = () => {},
    removeItem = () => {},
    clearCart = () => {},
    applyCoupon = () => {},
    removeCoupon = () => {},
    cartLoaded = false,
  } = cartContext;

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const handleClearCart = async () => {
    try {
      await clearCart();
      setToast({ message: 'Cart cleared successfully', type: 'success' });
    } catch (err) {
      setToast({ message: 'Failed to clear cart', type: 'error' });
    } finally {
      setConfirmClearOpen(false);
    }
  };

  // Wait for the saved cart to load before showing the empty state, so a page
  // refresh does not flash "Your Cart is Empty" for a customer with items.
  if (!cartLoaded) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <EmptyState
          icon={ShoppingCart}
          title="Your Cart is Empty"
          description="Looks like you haven't added anything to your cart yet. Explore popular restaurants in Ahmedabad and pick something delicious!"
          actionText="Browse Restaurants"
          onAction={() => navigate('/restaurants')}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Clear Cart Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmClearOpen}
        title="Clear Entire Cart?"
        message="Are you sure you want to remove all items from your cart? This cannot be undone."
        confirmText="Yes, Clear Cart"
        cancelText="Cancel"
        onConfirm={handleClearCart}
        onCancel={() => setConfirmClearOpen(false)}
      />

      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header & Restaurant Name */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">
              <Store className="w-4 h-4 text-[#B4691F]" /> Ordering From
            </div>
            <h1 className="text-2xl font-extrabold text-[#4B1416]">
              {restaurant?.name || 'Selected Restaurant'}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {restaurant?.address?.area || 'Ahmedabad'} • {items.length} {items.length === 1 ? 'item' : 'items'} in cart
            </p>
          </div>

          <button
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-4 py-2 rounded-xl transition self-start sm:self-auto"
          >
            <Trash2 className="w-4 h-4" /> Clear Cart
          </button>
        </div>

        {/* Two-Column Grid: Left=Cart Items + Coupon, Right=Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* Items List */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
              <h2 className="text-lg font-bold text-[#4B1416] border-b pb-3">Items in Your Order</h2>
              <div className="divide-y divide-slate-100">
                {items.map((item) => (
                  <CartItem
                    key={item.dish?._id || item._id}
                    item={item}
                    onUpdateQuantity={(qty) => updateQuantity(item.dish?._id || item._id, qty)}
                    onRemove={() => removeItem(item.dish?._id || item._id)}
                  />
                ))}
              </div>

              <div className="pt-2 text-center">
                <Link
                  to={restaurant?._id ? `/restaurant/${restaurant._id}` : '/restaurants'}
                  className="text-xs font-bold text-[#B4691F] hover:underline"
                >
                  + Add more items from {restaurant?.name || 'this restaurant'}
                </Link>
              </div>
            </div>

            {/* Coupon Section */}
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <div className="flex items-center gap-2 mb-4">
                <Tag className="w-4 h-4 text-[#B4691F]" />
                <h3 className="font-bold text-sm text-[#4B1416]">Have a Promo Code?</h3>
              </div>
              <CouponApply
                currentCoupon={coupon}
                onApply={applyCoupon}
                onRemove={removeCoupon}
              />
            </div>

            {/* Safe Delivery Guarantee */}
            <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-100 flex items-center gap-3 text-xs text-amber-900">
              <ShieldCheck className="w-5 h-5 text-amber-700 flex-shrink-0" />
              <span>Contactless & sanitized delivery guarantee on all Ahmedabad orders.</span>
            </div>
          </div>

          {/* Right Column: Order Summary Sidebar */}
          <div className="lg:col-span-5 sticky top-24 space-y-6">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-6">
              <h2 className="text-lg font-bold text-[#4B1416] border-b pb-3">Order Summary</h2>

              {/* CartSummary renders the single "Proceed to Checkout" button
                  inside this Order Summary card; do not add another one here. */}
              <CartSummary
                subtotal={subtotal}
                deliveryFee={deliveryFee}
                discount={discount}
                total={total}
                coupon={coupon}
                showCheckoutBtn
                checkoutLink="/checkout"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
