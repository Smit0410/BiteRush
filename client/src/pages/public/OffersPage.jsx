import React, { useState, useEffect } from 'react';
import { Tag, Copy, Check, Clock, IndianRupee, Sparkles } from 'lucide-react';
import couponService from '../../services/couponService';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Toast from '../../components/common/Toast';

const OffersPage = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchOffers = async () => {
      try {
        setLoading(true);
        const res = await couponService.getActive();
        const data = res?.data || res;
        setCoupons(Array.isArray(data) ? data : []);
      } catch (err) {
        setToast({ message: err?.message || 'Failed to fetch active offers', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchOffers();
  }, []);

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setToast({ message: `Coupon code "${code}" copied to clipboard!`, type: 'success' });
    setTimeout(() => {
      setCopiedCode(null);
    }, 2500);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Limited Time';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-10 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Page Header */}
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 bg-[#B4691F]/10 text-[#B4691F] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Best Deals & Discounts
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4B1416]">
            BiteRush Coupons & Offers
          </h1>
          <p className="text-gray-500 text-sm mt-2">
            Copy any promo code and apply it during checkout to save big on your meals in Ahmedabad.
          </p>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : coupons.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coupons.map((coupon) => (
              <div
                key={coupon._id || coupon.code}
                className="rounded-3xl bg-gradient-to-br from-orange-500 via-[#B4691F] to-amber-600 text-white p-6 shadow-xl flex flex-col justify-between relative overflow-hidden"
              >
                {/* Background decorative circles */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />

                <div className="space-y-4 relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 bg-black/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold tracking-wide">
                      <Tag className="w-3.5 h-3.5" />
                      {coupon.discountType === 'percentage'
                        ? `${coupon.discountValue}% DISCOUNT`
                        : `₹${coupon.discountValue} FLAT OFF`}
                    </span>
                    <span className="text-xs text-orange-100 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Exp: {formatDate(coupon.expiryDate)}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-2xl font-black">{coupon.title || `Save ${coupon.discountValue}%`}</h2>
                    <p className="text-xs text-orange-100 mt-1.5 leading-relaxed">
                      {coupon.description || 'Special limited time promotional discount on tasty meals.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-orange-100 pt-1">
                    <span className="flex items-center gap-1 bg-white/15 px-2.5 py-1 rounded-lg">
                      <IndianRupee className="w-3 h-3" /> Min Order: ₹{coupon.minOrderAmount || 149}
                    </span>
                    {coupon.maxDiscount && (
                      <span className="bg-white/15 px-2.5 py-1 rounded-lg">
                        Max: ₹{coupon.maxDiscount}
                      </span>
                    )}
                  </div>
                </div>

                {/* Coupon Code Strip */}
                <div className="mt-6 pt-4 border-t border-white/20 flex items-center justify-between relative z-10">
                  <div className="font-mono font-black tracking-widest text-lg bg-white/20 px-3.5 py-1.5 rounded-xl border border-dashed border-white/40">
                    {coupon.code}
                  </div>

                  <button
                    onClick={() => handleCopy(coupon.code)}
                    className="flex items-center gap-1.5 bg-white text-[#B4691F] hover:bg-orange-50 active:scale-95 font-bold text-xs px-4 py-2 rounded-xl transition shadow"
                  >
                    {copiedCode === coupon.code ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-green-600" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No Active Offers"
            description="We are preparing new exciting coupons. Check back shortly!"
          />
        )}
      </div>
    </div>
  );
};

export default OffersPage;
