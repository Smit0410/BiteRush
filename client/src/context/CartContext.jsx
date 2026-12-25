import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import cartService from '../services/cartService';
import { useAuth } from './AuthContext';

export const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cartLoaded, setCartLoaded] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!user) {
      setCart(null);
      setCartLoaded(true);
      return;
    }
    setLoading(true);
    try {
      const res = await cartService.get();
      setCart(res?.data || res);
    } catch (err) {
      console.error('Failed to fetch cart:', err);
    } finally {
      setLoading(false);
      setCartLoaded(true);
    }
  }, [user]);

  useEffect(() => {
    // Wait until the saved session is checked. Otherwise a direct visit to
    // /checkout sees an empty cart and redirects to /cart too early.
    if (authLoading) return;
    if (user && user.role === 'customer') {
      fetchCart();
    } else {
      setCart(null);
      setCartLoaded(true);
    }
  }, [user, authLoading, fetchCart]);

  // Derived values. These names are what the cart, checkout and restaurant
  // pages read, so they are exposed alongside the raw cart document.
  const items = cart?.items || [];
  const restaurant = cart?.restaurant || null;
  const subtotal = cart?.subtotal || 0;
  const deliveryFee = cart?.deliveryFee ?? 30;
  const discount = cart?.discount || 0;
  const total = cart?.total || 0;
  const coupon = cart?.coupon?.code ? cart.coupon : null;

  const cartCount = useMemo(
    () => items.reduce((sum, item) => sum + (item.qty || item.quantity || 1), 0),
    [items]
  );

  const cartTotal = total;

  const addToCart = async (dishId, qty = 1) => {
    setLoading(true);
    try {
      const res = await cartService.add({ dishId, qty });
      const updatedCart = res?.data || res;
      setCart(updatedCart);
      return { success: true, cart: updatedCart };
    } catch (err) {
      // 409 Conflict: items from another restaurant
      if (err.statusCode === 409 || err.status === 409 || err.response?.status === 409) {
        return {
          conflict: true,
          message: err.message || 'Cart contains items from another restaurant.',
        };
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateQty = async (dishId, qty) => {
    setLoading(true);
    try {
      const res = await cartService.update({ dishId, qty });
      const updatedCart = res?.data || res;
      setCart(updatedCart);
      return updatedCart;
    } catch (err) {
      console.error('Failed to update cart qty:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const removeFromCart = async (dishId) => {
    setLoading(true);
    try {
      const res = await cartService.remove(dishId);
      const updatedCart = res?.data || res;
      setCart(updatedCart);
      return updatedCart;
    } catch (err) {
      console.error('Failed to remove item from cart:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const clearCart = async () => {
    setLoading(true);
    try {
      await cartService.clear();
      setCart((prev) => (prev ? { ...prev, items: [], restaurant: null, subtotal: 0, discount: 0, total: 0 } : null));
    } catch (err) {
      console.error('Failed to clear cart:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Clear the local cart state only. Used after an order is placed, because the
  // server already emptied the cart (avoids a duplicate clear request).
  const resetCart = () => {
    setCart((prev) => (prev ? { ...prev, items: [], restaurant: null, coupon: {}, subtotal: 0, discount: 0, total: 0 } : null));
  };

  const applyCoupon = async (code) => {
    setLoading(true);
    try {
      const res = await cartService.applyCoupon(code);
      const updatedCart = res?.data || res;
      setCart(updatedCart);
      return { success: true, message: res?.message || 'Coupon applied successfully!' };
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const removeCoupon = async () => {
    setLoading(true);
    try {
      const res = await cartService.removeCoupon();
      const updatedCart = res?.data || res;
      setCart(updatedCart);
      return updatedCart;
    } catch (err) {
      console.error('Failed to remove coupon:', err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        items,
        restaurant,
        subtotal,
        deliveryFee,
        discount,
        total,
        coupon,
        cartCount,
        cartTotal,
        loading,
        cartLoaded,
        fetchCart,
        addToCart,
        updateQty,
        updateQuantity: updateQty,
        removeFromCart,
        removeItem: removeFromCart,
        clearCart,
        resetCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export default CartContext;
