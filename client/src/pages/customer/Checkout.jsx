import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, CreditCard, CheckCircle2 } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import orderService from '../../services/orderService';
import CartSummary from '../../components/cart/CartSummary';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { useToast } from '../../components/common/Toast';

const Checkout = () => {
  const { cart, clearCart } = useCart();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    line1: '',
    area: 'Navrangpura',
    city: 'Ahmedabad',
    pincode: '380009',
  });
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [loading, setLoading] = useState(false);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!address.line1.trim() || !address.area.trim()) {
      addToast('Please enter your complete delivery address', 'warning');
      return;
    }

    setLoading(true);
    try {
      const orderPayload = {
        deliveryAddress: address,
        paymentMethod,
      };
      const res = await orderService.create(orderPayload);
      const createdOrder = res?.data || res;
      addToast('Order placed successfully! Preparing your feast.', 'success');
      await clearCart();
      navigate(`/order-confirmation/${createdOrder._id || createdOrder.id || ''}`);
    } catch (err) {
      addToast(err?.message || 'Failed to place order', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Checkout</h1>
        <p className="text-sm text-gray-500 mt-0.5">Finalize your delivery address and payment</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <form onSubmit={handlePlaceOrder} className="lg:col-span-2 space-y-6">
          {/* Delivery Address */}
          <div className="card p-6 border border-gray-100 bg-white space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-secondary" />
              <h3 className="text-base font-bold text-primary">Delivery Address</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="House / Flat / Street *"
                value={address.line1}
                onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                placeholder="e.g. 402, Shivalik Plaza"
                required
              />
              <Input
                label="Area / Locality *"
                value={address.area}
                onChange={(e) => setAddress({ ...address, area: e.target.value })}
                placeholder="e.g. Navrangpura"
                required
              />
              <Input label="City" value={address.city} disabled />
              <Input
                label="Pincode"
                value={address.pincode}
                onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                placeholder="380009"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="card p-6 border border-gray-100 bg-white space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-secondary" />
              <h3 className="text-base font-bold text-primary">Payment Option</h3>
            </div>

            <div className="space-y-3">
              {[
                { id: 'cod', label: 'Cash on Delivery (COD)', desc: 'Pay with cash or UPI at your doorstep' },
                { id: 'online', label: 'Online Payment (UPI, Cards, NetBanking)', desc: 'Instant safe digital payment' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                    paymentMethod === opt.id
                      ? 'border-secondary bg-secondary/5 ring-1 ring-secondary'
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={opt.id}
                    checked={paymentMethod === opt.id}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="mt-1 w-4 h-4 text-secondary focus:ring-secondary"
                  />
                  <div>
                    <p className="font-bold text-sm text-gray-800">{opt.label}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <Button type="submit" loading={loading} className="w-full !py-4 text-base">
            Confirm & Place Order
          </Button>
        </form>

        <div>
          <CartSummary showCheckoutBtn={false} />
        </div>
      </div>
    </div>
  );
};

export default Checkout;
