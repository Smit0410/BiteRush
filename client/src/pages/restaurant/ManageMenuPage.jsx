import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  Utensils,
  Filter,
  DollarSign,
  AlertCircle,
} from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import dishService from '../../services/dishService';
import categoryService from '../../services/categoryService';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';
import getImageUrl from '../../utils/imageUrl';

const ManageMenuPage = () => {
  const navigate = useNavigate();

  const [restaurant, setRestaurant] = useState(null);
  const [categories, setCategories] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleteDishId, setDeleteDishId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await restaurantService.getMyRestaurant();
      const rData = res?.data || res;
      setRestaurant(rData);

      if (rData?._id) {
        const [catRes, dishesRes] = await Promise.allSettled([
          categoryService.getAll(),
          dishService.getByRestaurant(rData._id),
        ]);

        if (catRes.status === 'fulfilled') {
          const cData = catRes.value?.data || catRes.value;
          setCategories(Array.isArray(cData) ? cData : []);
        }

        if (dishesRes.status === 'fulfilled') {
          const dData = dishesRes.value?.data || dishesRes.value;
          setDishes(Array.isArray(dData) ? dData : []);
        }
      }
    } catch (err) {
      setToast({ message: 'Failed to load restaurant menu data', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleAvailability = async (dishId, currentVal) => {
    try {
      await dishService.setAvailability(dishId, !currentVal);
      setDishes((prev) =>
        prev.map((d) => (d._id === dishId ? { ...d, isAvailable: !currentVal } : d))
      );
      setToast({
        message: `Dish availability ${!currentVal ? 'enabled' : 'disabled'}`,
        type: 'success',
      });
    } catch (err) {
      setToast({ message: 'Failed to update availability', type: 'error' });
    }
  };

  const handleDeleteDish = async () => {
    if (!deleteDishId) return;
    try {
      setActionLoading(true);
      await dishService.delete(deleteDishId);
      setDishes((prev) => prev.filter((d) => d._id !== deleteDishId));
      setToast({ message: 'Dish deleted successfully', type: 'success' });
      setDeleteDishId(null);
    } catch (err) {
      setToast({ message: err?.message || 'Failed to delete dish', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const filteredDishes = dishes.filter((dish) => {
    if (!selectedCategory) return true;
    const catId = dish.category?._id || dish.category;
    return catId === selectedCategory;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteDishId}
        title="Delete Dish?"
        message="Are you sure you want to permanently delete this dish from your menu?"
        confirmText="Yes, Delete Dish"
        cancelText="Cancel"
        onConfirm={handleDeleteDish}
        onCancel={() => setDeleteDishId(null)}
      />

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Manage Menu</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              {restaurant?.name || 'Your Kitchen'} • {dishes.length} Total Dishes
            </p>
          </div>

          <Link
            to="/restaurant/dishes/add"
            className="bg-[#B4691F] hover:bg-[#8E4E14] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow flex items-center gap-2 transition self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Add New Dish
          </Link>
        </div>

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Categories List */}
          <div className="lg:col-span-3 bg-white p-4 rounded-3xl shadow-sm border border-slate-100 space-y-1">
            <h3 className="text-xs uppercase tracking-wider font-bold text-gray-400 px-3 py-2">
              Filter by Category
            </h3>

            <button
              onClick={() => setSelectedCategory(null)}
              className={`w-full text-left text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl transition flex items-center justify-between ${
                selectedCategory === null
                  ? 'bg-[#4B1416] text-white shadow-sm'
                  : 'text-gray-600 hover:bg-slate-50'
              }`}
            >
              <span>All Dishes</span>
              <span
                className={`text-xs rounded-full px-2 py-0.5 ${
                  selectedCategory === null ? 'bg-white/20 text-white' : 'bg-slate-100 text-gray-500'
                }`}
              >
                {dishes.length}
              </span>
            </button>

            {categories.map((cat) => {
              const count = dishes.filter(
                (d) => (d.category?._id || d.category) === cat._id
              ).length;
              return (
                <button
                  key={cat._id}
                  onClick={() => setSelectedCategory(cat._id)}
                  className={`w-full text-left text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl transition flex items-center justify-between ${
                    selectedCategory === cat._id
                      ? 'bg-[#4B1416] text-white shadow-sm'
                      : 'text-gray-600 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span
                    className={`ml-2 text-xs rounded-full px-2 py-0.5 ${
                      selectedCategory === cat._id
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-gray-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right Column: Dishes List */}
          <div className="lg:col-span-9 space-y-4">
            {filteredDishes.length > 0 ? (
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 divide-y divide-slate-100 overflow-hidden">
                {filteredDishes.map((dish) => (
                  <div
                    key={dish._id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition"
                  >
                    <div className="flex items-center gap-4">
                      {/* Image Thumbnail */}
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-100 overflow-hidden flex-shrink-0 border border-slate-200">
                        {getImageUrl(dish.image) ? (
                          <img src={getImageUrl(dish.image)} alt={dish.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#4B1416] font-bold text-xl">
                            🍲
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-3.5 h-3.5 rounded border flex items-center justify-center p-0.5 ${
                              dish.isVeg ? 'border-green-600' : 'border-red-600'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                dish.isVeg ? 'bg-green-600' : 'bg-red-600'
                              }`}
                            />
                          </span>
                          <h3 className="font-bold text-sm sm:text-base text-[#4B1416]">{dish.name}</h3>
                          {dish.isPopular && (
                            <span className="text-[10px] font-bold bg-[#B4691F]/10 text-[#B4691F] border border-[#B4691F]/30 px-1.5 py-0.5 rounded-full uppercase">
                              Bestseller
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-gray-500 line-clamp-1 max-w-md">
                          {dish.description || 'Tasty fresh dish prepared by kitchen.'}
                        </p>

                        <div className="flex items-center gap-2 pt-0.5">
                          <span className="font-extrabold text-sm text-[#B4691F]">
                            ₹{dish.discountedPrice || dish.price}
                          </span>
                          {dish.discountedPrice && dish.discountedPrice < dish.price && (
                            <span className="text-xs text-gray-400 line-through font-medium">
                              ₹{dish.price}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions & Availability Toggle */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 self-stretch sm:self-auto pt-2 sm:pt-0 border-t sm:border-t-0">
                      {/* Availability Toggle Switch */}
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-gray-500">
                          {dish.isAvailable ? 'In Stock' : 'Out of Stock'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(dish._id, dish.isAvailable)}
                          className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                            dish.isAvailable ? 'bg-green-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 bg-white rounded-full block shadow transform transition-transform ${
                              dish.isAvailable ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Edit & Delete Buttons */}
                      <div className="flex items-center gap-1 border-l pl-3">
                        <button
                          onClick={() => navigate(`/restaurant/dishes/${dish._id}/edit`)}
                          className="p-2 rounded-xl text-gray-600 hover:text-[#4B1416] hover:bg-slate-100 transition"
                          title="Edit Dish"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteDishId(dish._id)}
                          className="p-2 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 transition"
                          title="Delete Dish"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Utensils}
                title="No dishes in this category"
                description="Add new delicious dishes to expand your restaurant's digital menu."
                actionText="Add New Dish"
                onAction={() => navigate('/restaurant/dishes/add')}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManageMenuPage;
