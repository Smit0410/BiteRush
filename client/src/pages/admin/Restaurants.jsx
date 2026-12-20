import { useState, useEffect } from 'react';
import restaurantService from '../../services/restaurantService';
import Spinner from '../../components/common/Spinner';

const Restaurants = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    restaurantService.getAll().then((res) => {
      const list = res?.data?.restaurants || res?.data || [];
      setRestaurants(Array.isArray(list) ? list : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">All Restaurants</h1>
        <p className="text-sm text-gray-500 mt-0.5">Directory of registered food establishments</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="card border border-gray-100 bg-white overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase">
                <th className="py-3 px-6">Restaurant</th>
                <th className="py-3 px-6">Owner</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Approved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {restaurants.map((r) => (
                <tr key={r._id || r.id} className="hover:bg-gray-50">
                  <td className="py-3.5 px-6 font-bold text-gray-900">{r.name}</td>
                  <td className="py-3.5 px-6 text-gray-600">{r.owner?.name || 'Owner'}</td>
                  <td className="py-3.5 px-6">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {r.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3.5 px-6">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.isApproved ? 'bg-amber-100 text-amber-700' : 'bg-amber-100 text-amber-700'}`}>
                      {r.isApproved ? 'Approved' : 'Pending'}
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

export default Restaurants;
