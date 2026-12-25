import { useState } from 'react';
import { Tag, Check, X } from 'lucide-react';
import { useCart } from '../../hooks/useCart';
import { useToast } from '../common/Toast';

const CouponApply = () => {
  const { cart, applyCoupon, removeCoupon } = useCart();
  const { addToast } = useToast();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const appliedCoupon = cart?.coupon?.code ? cart.coupon : null;

  const handleApply = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;

    setLoading(true);
    try {
      const res = await applyCoupon(code.trim().toUpperCase());
      addToast(res?.message || 'Coupon applied successfully!', 'success');
      setCode('');
    } catch (err) {
      addToast(err?.message || 'Invalid or inapplicable coupon code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async () => {
    setLoading(true);
    try {
      await removeCoupon();
      addToast('Coupon removed', 'info');
    } catch (err) {
      addToast('Failed to remove coupon', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-5 border border-gray-100 bg-white">
      <div className="flex items-center gap-2 mb-3">
        <Tag className="w-4 h-4 text-secondary" />
        <h4 className="text-sm font-bold text-primary">Coupons & Offers</h4>
      </div>

      {appliedCoupon ? (
        <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <div>
              <p className="text-xs font-bold text-emerald-800 tracking-wider uppercase">
                {appliedCoupon.code}
              </p>
              <p className="text-[11px] text-emerald-600">
                You saved ₹{cart?.discount || 0} on this order!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            disabled={loading}
            className="p-1 rounded-lg text-emerald-700 hover:bg-emerald-100 transition-colors"
            title="Remove coupon"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <form onSubmit={handleApply} className="flex gap-2">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ENTER PROMO CODE"
            className="flex-1 min-w-0 uppercase text-xs font-semibold px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary"
          />
          <button
            type="submit"
            disabled={loading || !code.trim()}
            className="btn-primary !px-4 !py-2.5 !text-xs font-bold shrink-0 disabled:opacity-50"
          >
            {loading ? 'Applying...' : 'Apply'}
          </button>
        </form>
      )}
    </div>
  );
};

export default CouponApply;
