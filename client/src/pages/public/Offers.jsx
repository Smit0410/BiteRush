import { useState, useEffect } from 'react';
import { Tag, Copy, Check } from 'lucide-react';
import couponService from '../../services/couponService';
import Spinner from '../../components/common/Spinner';
import { useToast } from '../../components/common/Toast';

const Offers = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);
  const { addToast } = useToast();

  useEffect(() => {
    const fetchOffers = async () => {
      try {
        const res = await couponService.getActive();
        const list = res?.data || res || [];
        setCoupons(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchOffers();
  }, []);

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    addToast(`Coupon code ${code} copied!`, 'success');
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-extrabold text-primary">Exclusive Offers & Coupons</h1>
        <p className="text-sm text-gray-500 mt-1">Apply these discount codes at checkout to save big on your feast!</p>
      </div>

      {loading ? (
        <Spinner />
      ) : coupons.length === 0 ? (
        <div className="text-center py-16 text-gray-500">No active offers currently available. Check back soon!</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {coupons.map((coupon) => (
            <div key={coupon._id || coupon.id} className="card p-6 border border-gray-100 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-lg bg-secondary/10 text-secondary text-xs font-black tracking-wider uppercase border border-secondary/20">
                    {coupon.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(coupon.code)}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-secondary hover:bg-gray-100 transition-colors"
                    title="Copy Code"
                  >
                    {copiedCode === coupon.code ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>

                <h3 className="font-bold text-lg text-primary mt-3">
                  {coupon.discountType === 'percentage'
                    ? `${coupon.discountValue}% OFF`
                    : `₹${coupon.discountValue} FLAT OFF`}
                </h3>

                <p className="text-xs text-gray-500 mt-1">
                  On orders above ₹{coupon.minOrderAmount || 0}
                  {coupon.maxDiscount ? ` (Up to ₹${coupon.maxDiscount})` : ''}
                </p>
              </div>

              <div className="pt-3 border-t border-gray-100 text-[11px] text-gray-400">
                Expires on: {coupon.expiryDate ? new Date(coupon.expiryDate).toLocaleDateString() : 'Limited time'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Offers;
