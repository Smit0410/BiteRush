import { useState, useEffect } from 'react';
import couponService from '../../services/couponService';
import Spinner from '../../components/common/Spinner';

const Offers = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    couponService.getAll().then((res) => {
      const list = res?.data || res || [];
      setCoupons(Array.isArray(list) ? list : []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Promotions & Coupons</h1>
        <p className="text-sm text-gray-500 mt-0.5">Custom offers for your restaurant</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {coupons.map((c) => (
            <div key={c._id || c.id} className="card p-5 border border-gray-100 bg-white space-y-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-secondary/10 text-secondary uppercase">
                {c.code}
              </span>
              <h3 className="font-bold text-base text-gray-900 mt-1">
                {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
              </h3>
              <p className="text-xs text-gray-500">Min order ₹{c.minOrderAmount || 0}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Offers;
