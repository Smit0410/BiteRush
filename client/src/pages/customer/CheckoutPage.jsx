import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  CreditCard,
  CheckCircle,
  Plus,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Banknote,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import userService from '../../services/userService';
import orderService from '../../services/orderService';
import CartSummary from '../../components/cart/CartSummary';
import Spinner from '../../components/common/Spinner';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Toast from '../../components/common/Toast';

const STEPS = [
  { id: 1, title: 'Delivery Address', icon: MapPin },
  { id: 2, title: 'Payment Method', icon: CreditCard },
  { id: 3, title: 'Review & Place', icon: CheckCircle },
];

const CheckoutPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const cartContext = useCart() || {};
  const {
    items = [],
    restaurant = null,
    subtotal = 0,
    deliveryFee = 40,
    discount = 0,
    total = 0,
    coupon = null,
    resetCart = () => {},
    cartLoaded = false,
  } = cartContext;

  // Minimum order check, using the server-computed subtotal in the cart.
  const minOrder = Math.max(0, Number(restaurant?.minOrder) || 0);
  const remainingForMinOrder = Math.max(0, Math.ceil(minOrder - subtotal));
  const belowMinimum = items.length > 0 && minOrder > 0 && subtotal < minOrder;

  const [currentStep, setCurrentStep] = useState(1);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [addressLoading, setAddressLoading] = useState(true);

  // New Address form
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    line1: '',
    line2: '',
    area: 'Bodakdev',
    city: 'Ahmedabad',
    pincode: '380054',
    landmark: '',
    isDefault: false,
  });

  // Payment
  const [paymentMethod, setPaymentMethod] = useState('cod'); // 'cod' | 'online'
  const [notes, setNotes] = useState({
    restaurantNotes: '',
    deliveryNotes: '',
  });

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  // Guards against a second click placing the same order twice.
  const submittingRef = useRef(false);
  const orderPlacedRef = useRef(false);

  // Redirect to the cart only once the cart has finished loading, otherwise a
  // direct visit to /checkout would bounce back before items arrive.
  useEffect(() => {
    if (!orderPlacedRef.current && cartLoaded && items.length === 0) {
      navigate('/cart');
    }
  }, [items, cartLoaded, navigate]);

  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        setAddressLoading(true);
        const res = await userService.getAddresses();
        const data = res?.data || res;
        const list = Array.isArray(data) ? data : [];
        setAddresses(list);

        const defaultAddr = list.find((a) => a.isDefault) || list[0];
        if (defaultAddr) {
          setSelectedAddress(defaultAddr);
        } else {
          setShowNewAddressForm(true);
        }
      } catch (err) {
        console.error('Error fetching addresses', err);
      } finally {
        setAddressLoading(false);
      }
    };

    fetchAddresses();
  }, []);

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    if (!newAddress.line1.trim() || !newAddress.area.trim()) {
      setToast({ message: 'Street Address and Area are required', type: 'error' });
      return;
    }

    try {
      setLoading(true);
      const res = await userService.addAddress(newAddress);
      const created = res?.data || res;
      setAddresses((prev) => [...prev, created]);
      setSelectedAddress(created);
      setShowNewAddressForm(false);
      setToast({ message: 'New address saved!', type: 'success' });
    } catch (err) {
      setToast({ message: err?.message || 'Failed to save address', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (submittingRef.current) return;
    if (!selectedAddress) {
      setToast({ message: 'Please select a delivery address', type: 'error' });
      setCurrentStep(1);
      return;
    }
    if (belowMinimum) {
      setToast({
        message: `Minimum order is ₹${minOrder}. Add ₹${remainingForMinOrder} more to check out.`,
        type: 'error',
      });
      return;
    }

    submittingRef.current = true;
    try {
      setLoading(true);
      const orderPayload = {
        deliveryAddress: {
          line1: selectedAddress.line1,
          line2: selectedAddress.line2 || '',
          area: selectedAddress.area,
          city: selectedAddress.city || 'Ahmedabad',
          pincode: selectedAddress.pincode || '380001',
          landmark: selectedAddress.landmark || '',
        },
        paymentMethod,
        restaurantNotes: notes.restaurantNotes,
        deliveryNotes: notes.deliveryNotes,
      };

      const res = await orderService.create(orderPayload);
      const createdOrder = res?.data || res;
      const orderId = createdOrder?._id || createdOrder?.order?._id;
      if (!orderId) throw new Error('Order was placed but no order id was returned');

      // The server already emptied the cart, so only reset local state here.
      orderPlacedRef.current = true;
      if (typeof resetCart === 'function') {
        resetCart();
      }

      setToast({ message: 'Order placed successfully!', type: 'success' });
      navigate(`/order-confirmation/${orderId}`);
    } catch (err) {
      setToast({
        message: err?.message || err?.response?.data?.message || 'Failed to place order. Try again.',
        type: 'error',
      });
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-6xl mx-auto space-y-8">
        {/* Step Indicator */}
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-around max-w-2xl mx-auto">
            {STEPS.map((s, idx) => {
              const IconComp = s.icon;
              const isPassed = currentStep > s.id;
              const isCurrent = currentStep === s.id;
              return (
                <React.Fragment key={s.id}>
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                        isPassed
                          ? 'bg-green-600 text-white'
                          : isCurrent
                          ? 'bg-[#4B1416] text-white shadow-md ring-4 ring-amber-100'
                          : 'bg-slate-100 text-gray-400'
                      }`}
                    >
                      {isPassed ? <CheckCircle className="w-5 h-5" /> : <IconComp className="w-4 h-4" />}
                    </div>
                    <span
                      className={`hidden sm:block text-xs font-bold ${
                        isCurrent ? 'text-[#4B1416]' : isPassed ? 'text-green-700' : 'text-gray-400'
                      }`}
                    >
                      {s.title}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`h-0.5 flex-1 mx-2 sm:mx-4 ${
                        currentStep > idx + 1 ? 'bg-green-600' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {belowMinimum && (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900 flex items-start gap-3"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold">
                Minimum order for {restaurant?.name || 'this restaurant'} is ₹{minOrder}
              </p>
              <p className="mt-0.5">Add ₹{remainingForMinOrder} more to your cart before you check out.</p>
            </div>
          </div>
        )}

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Steps Form (Left) */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-slate-100 space-y-6">
            {/* STEP 1: ADDRESS */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#4B1416]">Select Delivery Address</h2>
                    <p className="text-xs text-gray-500">Where should we deliver your order?</p>
                  </div>
                  <button
                    onClick={() => setShowNewAddressForm(!showNewAddressForm)}
                    className="text-xs font-bold text-[#B4691F] hover:text-[#8E4E14] flex items-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    {showNewAddressForm ? 'Cancel' : 'Add New'}
                  </button>
                </div>

                {/* Inline New Address Form */}
                {showNewAddressForm && (
                  <form onSubmit={handleSaveNewAddress} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                    <h4 className="text-sm font-bold text-[#4B1416]">New Address Details</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Label</label>
                        <select
                          value={newAddress.label}
                          onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                          className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white"
                        >
                          <option value="Home">Home</option>
                          <option value="Work">Work</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Area in Ahmedabad *</label>
                        <Input
                          value={newAddress.area}
                          onChange={(e) => setNewAddress({ ...newAddress, area: e.target.value })}
                          placeholder="e.g. Bodakdev, Vastrapur"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Flat / House / Street *</label>
                      <Input
                        value={newAddress.line1}
                        onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                        placeholder="House/Flat number, Street name"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Landmark</label>
                        <Input
                          value={newAddress.landmark}
                          onChange={(e) => setNewAddress({ ...newAddress, landmark: e.target.value })}
                          placeholder="Near landmark"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">Pincode</label>
                        <Input
                          value={newAddress.pincode}
                          onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                          placeholder="380001"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => setShowNewAddressForm(false)}
                        className="text-xs px-3 py-1.5"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={loading}
                        className="bg-[#4B1416] text-white text-xs px-4 py-1.5 rounded-lg"
                      >
                        Save Address
                      </Button>
                    </div>
                  </form>
                )}

                {/* Address Cards List */}
                {addressLoading ? (
                  <div className="py-8 flex justify-center">
                    <Spinner size="md" />
                  </div>
                ) : addresses.length > 0 ? (
                  <div className="space-y-3">
                    {addresses.map((addr) => (
                      <div
                        key={addr._id}
                        onClick={() => setSelectedAddress(addr)}
                        className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3 ${
                          selectedAddress?._id === addr._id
                            ? 'border-[#4B1416] bg-amber-50/30 shadow-sm'
                            : 'border-slate-100 hover:border-slate-200 bg-white'
                        }`}
                      >
                        <input
                          type="radio"
                          name="selectedAddress"
                          checked={selectedAddress?._id === addr._id}
                          onChange={() => setSelectedAddress(addr)}
                          className="mt-1 text-[#4B1416] focus:ring-[#4B1416]"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#4B1416]">{addr.label}</span>
                            {addr.isDefault && (
                              <span className="text-[10px] bg-slate-100 text-gray-600 px-2 py-0.5 rounded-full font-semibold">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                            {addr.line1}, {addr.area}, {addr.city} {addr.pincode && `- ${addr.pincode}`}
                          </p>
                          {addr.landmark && (
                            <p className="text-[11px] text-gray-400 mt-0.5">Landmark: {addr.landmark}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 text-center py-4">
                    No saved addresses found. Please add a delivery address above.
                  </p>
                )}

                <div className="pt-4 flex justify-end">
                  <button
                    onClick={() => {
                      if (!selectedAddress) {
                        setToast({ message: 'Please pick an address to continue', type: 'error' });
                        return;
                      }
                      if (belowMinimum) {
                        setToast({
                          message: `Minimum order is ₹${minOrder}. Add ₹${remainingForMinOrder} more to check out.`,
                          type: 'error',
                        });
                        return;
                      }
                      setCurrentStep(2);
                    }}
                    className="bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl shadow flex items-center gap-2"
                  >
                    <span>Continue to Payment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: PAYMENT METHOD */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <div className="border-b pb-4">
                  <h2 className="text-xl font-bold text-[#4B1416]">Select Payment Method</h2>
                  <p className="text-xs text-gray-500">Choose Cash on Delivery or simulated Instant Online Payment</p>
                </div>

                <div className="space-y-4">
                  {/* COD Option */}
                  <div
                    onClick={() => setPaymentMethod('cod')}
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition flex items-start gap-4 ${
                      paymentMethod === 'cod'
                        ? 'border-[#B4691F] bg-orange-50/20 shadow-sm'
                        : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-1 text-[#B4691F] focus:ring-[#B4691F]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Banknote className="w-5 h-5 text-green-600" />
                        <span className="font-bold text-sm text-gray-900">Cash on Delivery (COD)</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Pay cash or UPI scan directly to our delivery partner upon food arrival.
                      </p>
                    </div>
                  </div>

                  {/* Online Payment (Simulated) */}
                  <div
                    onClick={() => setPaymentMethod('online')}
                    className={`p-5 rounded-2xl border-2 cursor-pointer transition flex items-start gap-4 ${
                      paymentMethod === 'online'
                        ? 'border-[#B4691F] bg-orange-50/20 shadow-sm'
                        : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'online'}
                      onChange={() => setPaymentMethod('online')}
                      className="mt-1 text-[#B4691F] focus:ring-[#B4691F]"
                    />
                    <div className="flex-1 space-y-4">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-amber-600" />
                        <span className="font-bold text-sm text-gray-900">Pay Online (Card / UPI)</span>
                      </div>

                      {/* Fake Visa Card Box */}
                      {paymentMethod === 'online' && (
                        <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-[#4B1416] text-white shadow-md space-y-3 mt-3">
                          <div className="flex justify-between items-center text-xs font-mono text-slate-300">
                            <span>BiteRush Instant Pay</span>
                            <span className="font-bold text-sm tracking-wider text-amber-400">VISA</span>
                          </div>

                          <div className="space-y-2">
                            <input
                              type="text"
                              disabled
                              value="•••• •••• •••• 4242"
                              className="w-full bg-white/10 text-white font-mono text-xs p-2 rounded-lg border border-white/20 outline-none"
                            />
                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <input
                                type="text"
                                disabled
                                value="MM/YY: 12/28"
                                className="bg-white/10 text-white p-2 rounded-lg border border-white/20 outline-none"
                              />
                              <input
                                type="text"
                                disabled
                                value="CVV: •••"
                                className="bg-white/10 text-white p-2 rounded-lg border border-white/20 outline-none"
                              />
                            </div>
                          </div>

                          <p className="text-[10px] text-amber-200 flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Simulated secure test payment - no real funds will be charged.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                  <button
                    onClick={() => setCurrentStep(1)}
                    className="text-xs font-bold text-gray-500 hover:text-gray-800 flex items-center justify-center sm:justify-start gap-1"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to Address
                  </button>

                  <button
                    onClick={() => setCurrentStep(3)}
                    className="bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs sm:text-sm font-bold px-6 py-3 rounded-xl shadow flex items-center justify-center gap-2"
                  >
                    <span>Review Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: REVIEW & PLACE ORDER */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <div className="border-b pb-4">
                  <h2 className="text-xl font-bold text-[#4B1416]">Review Your Order</h2>
                  <p className="text-xs text-gray-500">Double check everything before placing your order</p>
                </div>

                {/* Delivery Address Summary */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Delivering To
                    </span>
                    <button
                      onClick={() => setCurrentStep(1)}
                      className="text-xs text-[#B4691F] font-bold hover:underline"
                    >
                      Change
                    </button>
                  </div>
                  <p className="text-sm font-bold text-[#4B1416]">{selectedAddress?.label}</p>
                  <p className="text-xs text-gray-600">
                    {selectedAddress?.line1}, {selectedAddress?.area}, Ahmedabad {selectedAddress?.pincode}
                  </p>
                </div>

                {/* Payment Method Summary */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex justify-between items-center">
                  <div>
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                      Payment Mode
                    </span>
                    <p className="text-sm font-bold text-[#4B1416] capitalize">
                      {paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : 'Online Payment (Simulated)'}
                    </p>
                  </div>
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="text-xs text-[#B4691F] font-bold hover:underline"
                  >
                    Change
                  </button>
                </div>

                {/* Instructions / Notes */}
                <div className="space-y-3 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Cooking Instructions for Restaurant
                    </label>
                    <textarea
                      rows={2}
                      value={notes.restaurantNotes}
                      onChange={(e) => setNotes({ ...notes, restaurantNotes: e.target.value })}
                      placeholder="e.g. Less spicy, extra green chutney, no onion..."
                      className="w-full text-xs p-3 rounded-xl border border-gray-200 outline-none focus:ring-1 focus:ring-[#4B1416]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Delivery Rider Instructions
                    </label>
                    <input
                      type="text"
                      value={notes.deliveryNotes}
                      onChange={(e) => setNotes({ ...notes, deliveryNotes: e.target.value })}
                      placeholder="e.g. Leave at door, call before arriving..."
                      className="w-full text-xs p-3 rounded-xl border border-gray-200 outline-none focus:ring-1 focus:ring-[#4B1416]"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 border-t">
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="text-xs font-bold text-gray-500 hover:text-gray-800 flex items-center justify-center sm:justify-start gap-1"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to Payment
                  </button>

                  <button
                    onClick={handlePlaceOrder}
                    disabled={loading || belowMinimum}
                    className="bg-[#B4691F] hover:bg-[#8E4E14] text-white text-sm font-bold px-8 py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Spinner size="sm" />
                        <span>Placing Order...</span>
                      </>
                    ) : (
                      <>
                        <span>Place Order • ₹{total}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Persistent Order Summary Sidebar (Right) */}
          <div className="lg:col-span-5 sticky top-24 space-y-4">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
              <h3 className="text-base font-bold text-[#4B1416] border-b pb-3">
                Items from {restaurant?.name || 'Restaurant'}
              </h3>

              {/* Items small list */}
              <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto space-y-2">
                {items.map((it) => (
                  <div key={it.dish?._id || it._id} className="pt-2 flex justify-between text-xs">
                    <span className="text-gray-700 font-medium">
                      {it.quantity || it.qty || 1}x {it.dish?.name || it.name}
                    </span>
                    <span className="font-bold text-gray-900">
                      ₹{((it.dish?.discountedPrice || it.dish?.price || it.price || 0) * (it.quantity || it.qty || 1))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t">
                <CartSummary
                  subtotal={subtotal}
                  deliveryFee={deliveryFee}
                  discount={discount}
                  total={total}
                  coupon={coupon}
                  heading=""
                  showCheckoutBtn={false}
                />
              </div>
            </div>

            <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-100 text-xs text-amber-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-700 flex-shrink-0" />
              <span>Safe and encrypted checkout powered by BiteRush Security.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
