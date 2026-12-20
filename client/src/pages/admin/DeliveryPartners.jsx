import { useState, useEffect } from 'react';
import deliveryService from '../../services/deliveryService';
import Spinner from '../../components/common/Spinner';

const DeliveryPartners = () => {
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    deliveryService.getAll().then((res) => {
      const list = res?.data?.partners || res?.data || [];
      setRiders(Array.isArray(list) ? list : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Delivery Partners</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage registered fleet riders across Ahmedabad</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="card border border-gray-100 bg-white overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase">
                <th className="py-3 px-6">Rider</th>
                <th className="py-3 px-6">Vehicle</th>
                <th className="py-3 px-6">Deliveries</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {riders.map((r) => (
                <tr key={r._id || r.id} className="hover:bg-gray-50">
                  <td className="py-3.5 px-6 font-bold text-gray-900">{r.user?.name || 'Rider'}</td>
                  <td className="py-3.5 px-6 text-gray-600">{r.vehicle?.type || 'Bike'} ({r.vehicle?.registrationNumber || 'GJ'})</td>
                  <td className="py-3.5 px-6 font-semibold">{r.totalDeliveries || 0}</td>
                  <td className="py-3.5 px-6">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.isOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                      {r.isOnline ? 'Online' : 'Offline'}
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

export default DeliveryPartners;
