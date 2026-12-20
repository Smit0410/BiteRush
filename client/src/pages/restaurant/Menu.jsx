import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Edit, Trash2, CheckCircle, XCircle } from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import dishService from '../../services/dishService';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import { useToast } from '../../components/common/Toast';

const Menu = () => {
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const loadMenu = async () => {
    try {
      const resRest = await restaurantService.getMyRestaurant();
      const rData = resRest?.data || resRest;
      if (rData?._id) {
        const resDishes = await dishService.getByRestaurant(rData._id);
        const list = resDishes?.data || resDishes || [];
        setDishes(Array.isArray(list) ? list : []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const handleToggleAvailability = async (id) => {
    try {
      await dishService.toggleAvailability(id);
      addToast('Availability updated', 'success');
      loadMenu();
    } catch (err) {
      addToast('Failed to update availability', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this dish?')) return;
    try {
      await dishService.delete(id);
      addToast('Dish deleted', 'info');
      loadMenu();
    } catch (err) {
      addToast('Failed to delete dish', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-3xl font-black text-primary">Menu Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage dishes, prices, and stock availability</p>
        </div>
        <Link to="/restaurant/dishes/add" className="btn-primary flex items-center gap-2 !py-2.5 !text-xs font-bold">
          <Plus className="w-4 h-4" />
          <span>Add New Dish</span>
        </Link>
      </div>

      {loading ? (
        <Spinner />
      ) : dishes.length === 0 ? (
        <div className="card p-12 text-center text-gray-500 bg-white">
          No dishes on the menu yet. Click "Add New Dish" to get started!
        </div>
      ) : (
        <div className="card border border-gray-100 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase">
                  <th className="py-3 px-6">Dish</th>
                  <th className="py-3 px-6">Price</th>
                  <th className="py-3 px-6">Type</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {dishes.map((dish) => (
                  <tr key={dish._id || dish.id} className="hover:bg-gray-50">
                    <td className="py-3.5 px-6 font-bold text-gray-800">{dish.name}</td>
                    <td className="py-3.5 px-6 font-semibold">₹{dish.price}</td>
                    <td className="py-3.5 px-6">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${dish.isVeg ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {dish.isVeg ? 'Veg' : 'Non-Veg'}
                      </span>
                    </td>
                    <td className="py-3.5 px-6">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(dish._id || dish.id)}
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${dish.isAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}
                      >
                        {dish.isAvailable ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="py-3.5 px-6 text-right space-x-2">
                      <Link to={`/restaurant/dishes/${dish._id || dish.id}/edit`} className="inline-block p-1 text-gray-400 hover:text-secondary">
                        <Edit className="w-4 h-4" />
                      </Link>
                      <button type="button" onClick={() => handleDelete(dish._id || dish.id)} className="p-1 text-gray-400 hover:text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Menu;
