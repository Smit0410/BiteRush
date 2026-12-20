import { useState, useEffect } from 'react';
import dishService from '../../services/dishService';
import Spinner from '../../components/common/Spinner';

const Dishes = () => {
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dishService.getAll().then((res) => {
      const list = res?.data?.dishes || res?.data || [];
      setDishes(Array.isArray(list) ? list : []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">All Dishes</h1>
        <p className="text-sm text-gray-500 mt-0.5">Catalog of all menu items across the platform</p>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="card border border-gray-100 bg-white overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase">
                <th className="py-3 px-6">Name</th>
                <th className="py-3 px-6">Restaurant</th>
                <th className="py-3 px-6">Price</th>
                <th className="py-3 px-6">Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {dishes.map((d) => (
                <tr key={d._id || d.id} className="hover:bg-gray-50">
                  <td className="py-3.5 px-6 font-bold text-gray-900">{d.name}</td>
                  <td className="py-3.5 px-6 text-gray-600">{d.restaurant?.name || 'Restaurant'}</td>
                  <td className="py-3.5 px-6 font-semibold">₹{d.price}</td>
                  <td className="py-3.5 px-6">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${d.isVeg ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {d.isVeg ? 'Veg' : 'Non-Veg'}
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

export default Dishes;
