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
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Coupon & Promo Codes</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage platform discount campaigns</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="card border border-gray-100 bg-white overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase">
                <th className="py-3 px-6">Code</th>
                <th className="py-3 px-6">Discount</th>
                <th className="py-3 px-6">Min Order</th>
                <th className="py-3 px-6">Expiry</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {coupons.map((c) => (
                <tr key={c._id || c.id} className="hover:bg-gray-50">
                  <td className="py-3.5 px-6 font-bold text-secondary">{c.code}</td>
                  <td className="py-3.5 px-6 font-semibold">
                    {c.discountType === 'percentage' ? `${c.discountValue}%` : `₹${c.discountValue}`}
                  </td>
                  <td className="py-3.5 px-6">₹{c.minOrderAmount || 0}</td>
                  <td className="py-3.5 px-6 text-xs text-gray-500">
                    {c.expiryDate ? new Date(c.expiryDate).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="py-3.5 px-6">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Offers;
