import { useState, useEffect } from 'react';
import donationService from '../../services/donationService';
import Spinner from '../../components/common/Spinner';

const Donations = () => {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    donationService.getAll().then((res) => {
      const list = res?.data?.donations || res?.data || [];
      setDonations(Array.isArray(list) ? list : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Food Donations Monitor</h1>
        <p className="text-sm text-gray-500 mt-0.5">Track food waste prevention and community claims</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="card border border-gray-100 bg-white overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase">
                <th className="py-3 px-6">Food Item</th>
                <th className="py-3 px-6">Donor</th>
                <th className="py-3 px-6">Quantity</th>
                <th className="py-3 px-6">Claimant</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {donations.map((d) => (
                <tr key={d._id || d.id} className="hover:bg-gray-50">
                  <td className="py-3.5 px-6 font-bold text-gray-900">{d.foodName}</td>
                  <td className="py-3.5 px-6 text-gray-600">{d.donor?.name || 'Donor'}</td>
                  <td className="py-3.5 px-6 font-semibold">{d.quantity} {d.unit}</td>
                  <td className="py-3.5 px-6 text-gray-500">{d.claimedBy?.name || 'None'}</td>
                  <td className="py-3.5 px-6">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-secondary/10 text-secondary uppercase">
                      {d.status}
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

export default Donations;
