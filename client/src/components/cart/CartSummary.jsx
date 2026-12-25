import { useNavigate } from 'react-router-dom';
import { IndianRupee, ArrowRight } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import Button from '../common/Button';

const CartSummary = ({
  subtotal: subtotalProp,
  deliveryFee: deliveryFeeProp,
  discount: discountProp,
  total: totalProp,
  showCheckoutBtn = true,
  checkoutLink = '/checkout',
  heading = 'Order Summary',
}) => {
  const { cart } = useCart();
  const navigate = useNavigate();

  // Explicit props win; otherwise read the live cart context.
  const subtotal = subtotalProp ?? cart?.subtotal ?? 0;
  const deliveryFee = deliveryFeeProp ?? cart?.deliveryFee ?? 0;
  const discount = discountProp ?? cart?.discount ?? 0;
  const total = totalProp ?? cart?.total ?? Math.max(0, subtotal + deliveryFee - discount);
  const minOrder = Math.max(0, Number(cart?.restaurant?.minOrder) || 0);
  const remainingForMinOrder = Math.max(0, Math.ceil(minOrder - subtotal));
  const belowMinimum = minOrder > 0 && subtotal < minOrder && (cart?.items?.length || 0) > 0;

  return (
    <div className="p-0">
      {heading && (
        <h3 className="text-lg font-bold text-primary mb-4 pb-3 border-b border-gray-100">{heading}</h3>
      )}

      <div className="space-y-3 text-sm">
        <div className="flex justify-between items-center text-gray-600">
          <span>Item Subtotal</span>
          <span className="font-semibold text-gray-900 flex items-center">
            <IndianRupee className="w-3.5 h-3.5" />
            {subtotal}
          </span>
        </div>

        <div className="flex justify-between items-center text-gray-600">
          <span>Delivery Partner Fee</span>
          <span className="font-semibold text-gray-900 flex items-center">
            {deliveryFee > 0 ? (
              <>
                <IndianRupee className="w-3.5 h-3.5" />
                {deliveryFee}
              </>
            ) : (
              <span className="text-green-600 font-bold uppercase text-xs">Free</span>
            )}
          </span>
        </div>

        {discount > 0 && (
          <div className="flex justify-between items-center text-emerald-600 font-medium">
            <span>Coupon Discount</span>
            <span className="font-semibold flex items-center">
              - <IndianRupee className="w-3.5 h-3.5" />
              {discount}
            </span>
          </div>
        )}

        <div className="pt-3 border-t border-gray-100 flex justify-between items-center text-base font-bold text-primary">
          <span>To Pay</span>
          <span className="text-xl text-primary font-black flex items-center">
            <IndianRupee className="w-4 h-4" />
            {total}
          </span>
        </div>
      </div>

      {showCheckoutBtn && belowMinimum && (
        <div
          role="alert"
          className="mt-5 p-3 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-900"
        >
          <p className="font-bold">Minimum order is ₹{minOrder}</p>
          <p className="mt-0.5">Add ₹{remainingForMinOrder} more to your cart to check out.</p>
        </div>
      )}

      {showCheckoutBtn && (
        <div className="mt-6">
          <Button
            onClick={() => navigate(checkoutLink)}
            disabled={!cart || cart?.items?.length === 0 || belowMinimum}
            className="w-full !py-3.5 shadow-lg shadow-secondary/20 flex items-center justify-center gap-2"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default CartSummary;
