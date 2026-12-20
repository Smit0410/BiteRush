import React, { useState, useEffect, useCallback } from 'react';
import {
  Utensils,
  Search,
  Filter,
  Trash2,
  Power,
  RefreshCw,
  Store,
} from 'lucide-react';
import dishService from '../../services/dishService';
import restaurantService from '../../services/restaurantService';
import Pagination from '../../components/common/Pagination';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';
import getImageUrl from '../../utils/imageUrl';

const ManageDishesPage = () => {
  const [dishes, setDishes] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [deleteDishId, setDeleteDishId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    restaurantService.getAll({ limit: 50 })
      .then((res) => {
        const d = res?.data || res;
        setRestaurants(d?.restaurants || (Array.isArray(d) ? d : []));
      })
      .catch(() => {});
  }, []);

  const fetchDishes = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 12 };
      if (search.trim()) params.search = search.trim();
      if (selectedRestaurant) params.restaurant = selectedRestaurant;

      const res = await dishService.getAll(params);
      const data = res?.data || res;

      const list = data?.dishes || (Array.isArray(data) ? data : []);
      setDishes(list);
      setTotal(data?.total || list.length);
      setTotalPages(data?.pages || Math.ceil(list.length / 12) || 1);
    } catch (err) {
      setToast({ message: 'Failed to fetch dishes catalog', type: 'error' });
      setDishes([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, selectedRestaurant]);

  useEffect(() => {
    fetchDishes();
  }, [fetchDishes]);

  const handleToggleAvailability = async (id, currentVal) => {
    try {
      await dishService.setAvailability(id, !currentVal);
      setDishes((prev) =>
        prev.map((d) => (d._id === id ? { ...d, isAvailable: !currentVal } : d))
      );
      setToast({
        message: `Dish availability ${!currentVal ? 'enabled' : 'disabled'}`,
        type: 'success',
      });
    } catch (err) {
      setToast({ message: 'Failed to update dish availability', type: 'error' });
    }
  };

  const handleDeleteDish = async () => {
    if (!deleteDishId) return;
    try {
      setActionLoading(true);
      await dishService.delete(deleteDishId);
      setToast({ message: 'Dish deleted successfully', type: 'success' });
      setDeleteDishId(null);
      fetchDishes();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to delete dish', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={!!deleteDishId}
        title="Delete Dish?"
        message="Are you sure you want to remove this dish from the platform? This cannot be undone."
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onConfirm={handleDeleteDish}
        onCancel={() => setDeleteDishId(null)}
      />

      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Manage All Dishes</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Platform-wide dish inventory and availability controls
            </p>
          </div>

          <button
            onClick={fetchDishes}
            className="self-start sm:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3.5 py-2 rounded-xl hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search dish name..."
              className="w-full text-xs pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 outline-none focus:ring-1 focus:ring-[#4B1416]"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">Restaurant:</span>
            <select
              value={selectedRestaurant}
              onChange={(e) => {
                setSelectedRestaurant(e.target.value);
                setPage(1);
              }}
              className="w-full md:w-auto text-xs py-2 px-3 rounded-xl border border-gray-200 bg-white font-medium outline-none"
            >
              <option value="">All Restaurants</option>
              {restaurants.map((r) => (
                <option key={r._id} value={r._id}>{r.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Dishes Table */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : dishes.length > 0 ? (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-gray-500 uppercase tracking-wider text-[11px]">
                      <th className="py-3.5 px-4">Dish</th>
                      <th className="py-3.5 px-4">Restaurant</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Diet</th>
                      <th className="py-3.5 px-4">Price</th>
                      <th className="py-3.5 px-4">Stock Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dishes.map((dish) => (
                      <tr key={dish._id} className="hover:bg-slate-50/60 transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center border border-slate-200 flex-shrink-0">
                              {getImageUrl(dish.image) ? (
                                <img src={getImageUrl(dish.image)} alt="" className="w-full h-full object-cover" />
                              ) : (
                                '🍲'
                              )}
                            </div>
                            <span className="font-bold text-gray-900">{dish.name}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-gray-700">
                          {dish.restaurant?.name || 'Restaurant'}
                        </td>
                        <td className="py-3.5 px-4 text-gray-500 text-xs">
                          {dish.category?.name || 'Category'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase ${
                              dish.isVeg
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {dish.isVeg ? 'Veg' : 'Non-Veg'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-[#4B1416]">
                          ₹{dish.discountedPrice || dish.price}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                              dish.isAvailable
                                ? 'bg-green-50 text-green-700'
                                : 'bg-slate-100 text-gray-500'
                            }`}
                          >
                            {dish.isAvailable ? 'Available' : 'Out of Stock'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleToggleAvailability(dish._id, dish.isAvailable)}
                              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition ${
                                dish.isAvailable ? 'text-amber-600 hover:bg-amber-50' : 'text-green-600 hover:bg-green-50'
                              }`}
                              title="Toggle availability"
                            >
                              <Power className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteDishId(dish._id)}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition"
                              title="Delete dish"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="pt-4 flex justify-center">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={(p) => setPage(p)}
                />
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            icon={Utensils}
            title="No Dishes Found"
            description="No dishes match your selected restaurant or search parameters."
          />
        )}
      </div>
    </div>
  );
};

export default ManageDishesPage;
