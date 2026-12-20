import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Upload, Save, Utensils } from 'lucide-react';
import dishService from '../../services/dishService';
import categoryService from '../../services/categoryService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import getImageUrl from '../../utils/imageUrl';

// Values must match the Dish schema enum: mild | medium | spicy
const SPICE_LEVELS = [
  { label: 'Mild', value: 'mild' },
  { label: 'Medium', value: 'medium' },
  { label: 'Spicy', value: 'spicy' },
  { label: 'Extra Spicy', value: 'spicy' },
];

const AddEditDishPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    price: '',
    discountedPrice: '',
    isVeg: true,
    spiceLevel: 'medium',
    preparationTime: '20',
    isAvailable: true,
    isPopular: false,
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const initPage = async () => {
      try {
        setLoading(true);
        const catRes = await categoryService.getAll();
        const catData = catRes?.data || catRes;
        const catList = Array.isArray(catData) ? catData : [];
        setCategories(catList);

        if (isEditing) {
          const dishRes = await dishService.getById(id);
          const dish = dishRes?.data || dishRes;
          if (dish) {
            setFormData({
              name: dish.name || '',
              description: dish.description || '',
              category: dish.category?._id || dish.category || (catList[0]?._id || ''),
              price: String(dish.price ?? ''),
              discountedPrice: dish.discountedPrice ? String(dish.discountedPrice) : '',
              isVeg: dish.isVeg !== false,
              spiceLevel: dish.spiceLevel || 'medium',
              preparationTime: String(dish.preparationTime ?? '20'),
              isAvailable: dish.isAvailable !== false,
              isPopular: dish.isPopular === true,
            });
            setImagePreview(getImageUrl(dish.image) || '');
          }
        } else if (catList.length > 0) {
          setFormData((prev) => ({ ...prev, category: catList[0]._id }));
        }
      } catch (err) {
        setToast({ message: err?.message || 'Failed to initialize dish form', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    initPage();
  }, [id, isEditing]);

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Dish name is required';
    if (!formData.category) errs.category = 'Category selection is required';
    if (!formData.price || Number(formData.price) <= 0) {
      errs.price = 'Valid price is required';
    }
    if (formData.discountedPrice && Number(formData.discountedPrice) >= Number(formData.price)) {
      errs.discountedPrice = 'Discounted price must be lower than the base price';
    }
    if (formData.preparationTime && Number(formData.preparationTime) < 1) {
      errs.preparationTime = 'Preparation time must be at least 1 minute';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!/^image\/(jpeg|jpg|png|gif|webp)$/.test(file.type)) {
      setToast({ message: 'Please choose a JPG, PNG, GIF or WEBP image', type: 'error' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setToast({ message: 'Image is too large. Maximum size is 5MB', type: 'error' });
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      setToast({ message: 'Please correct the highlighted form errors', type: 'error' });
      return;
    }

    try {
      setSaving(true);
      const data = new FormData();
      data.append('name', formData.name.trim());
      data.append('description', formData.description.trim());
      data.append('category', formData.category);
      data.append('price', String(formData.price));
      data.append('discountedPrice', formData.discountedPrice ? String(formData.discountedPrice) : '');
      data.append('isVeg', String(formData.isVeg));
      data.append('isAvailable', String(formData.isAvailable));
      data.append('isPopular', String(formData.isPopular));
      data.append('spiceLevel', formData.spiceLevel);
      data.append('preparationTime', String(formData.preparationTime || 15));

      if (imageFile) {
        data.append('image', imageFile);
      }

      if (isEditing) {
        await dishService.update(id, data);
        setToast({ message: 'Dish updated successfully!', type: 'success' });
      } else {
        await dishService.create(data);
        setToast({ message: 'New dish created successfully!', type: 'success' });
      }

      setTimeout(() => {
        navigate('/restaurant/menu');
      }, 700);
    } catch (err) {
      setToast({ message: err?.message || 'Failed to save dish', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="max-w-3xl mx-auto space-y-6">
        {/* Navigation */}
        <Link
          to="/restaurant/menu"
          className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-gray-900 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Menu
        </Link>

        {/* Title */}
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">
            {isEditing ? 'Edit Dish' : 'Add New Dish'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Fill in the dish details and upload a photo to display in your online menu.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-6">
          {/* Image Upload Box */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2">Dish Image</label>
            <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="w-28 h-28 rounded-2xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center flex-shrink-0 shadow-inner">
                {imagePreview ? (
                  <img src={imagePreview} alt="Dish Preview" className="w-full h-full object-cover" />
                ) : (
                  <Utensils className="w-10 h-10 text-gray-300" />
                )}
              </div>

              <div className="text-center sm:text-left space-y-2">
                <input
                  type="file"
                  id="dishImageInput"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
                <label
                  htmlFor="dishImageInput"
                  className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold text-[#4B1416] bg-white border border-gray-200 hover:bg-slate-50 px-4 py-2 rounded-xl transition shadow-sm"
                >
                  <Upload className="w-4 h-4 text-[#B4691F]" /> Choose Dish Photo
                </label>
                <p className="text-[11px] text-gray-400">
                  Recommended size: 600x600 px or standard landscape. Max 5MB.
                </p>
              </div>
            </div>
          </div>

          {/* Dish Name & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Dish Name *</label>
              <Input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Paneer Butter Masala"
                error={errors.name}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Food Category *</label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-gray-200 bg-white font-medium outline-none focus:ring-1 focus:ring-[#4B1416]"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
              {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category}</p>}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
            <textarea
              name="description"
              rows={3}
              value={formData.description}
              onChange={handleChange}
              placeholder="Appetizing description of ingredients and flavors..."
              className="w-full text-xs sm:text-sm p-3 rounded-xl border border-gray-200 outline-none focus:ring-1 focus:ring-[#4B1416]"
            />
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Price (₹) *</label>
              <Input
                type="number"
                name="price"
                min="1"
                value={formData.price}
                onChange={handleChange}
                placeholder="250"
                error={errors.price}
              />
              {errors.price && <p className="text-red-500 text-xs mt-1">{errors.price}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Discounted Price (₹) (Optional)
              </label>
              <Input
                type="number"
                name="discountedPrice"
                min="0"
                value={formData.discountedPrice}
                onChange={handleChange}
                placeholder="210"
                error={errors.discountedPrice}
              />
              {errors.discountedPrice && (
                <p className="text-red-500 text-xs mt-1">{errors.discountedPrice}</p>
              )}
            </div>
          </div>

          {/* Diet, Spice Level & Prep Time */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
            {/* Veg / Non-Veg */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">Diet Preference</label>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, isVeg: !formData.isVeg })}
                className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-2 ${
                  formData.isVeg
                    ? 'bg-green-50 text-green-700 border-green-500'
                    : 'bg-red-50 text-red-700 border-red-500'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    formData.isVeg ? 'bg-green-600' : 'bg-red-600'
                  }`}
                />
                <span>{formData.isVeg ? 'Veg' : 'Non-Veg'}</span>
              </button>
            </div>

            {/* Spice Level */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">Spice Level</label>
              <select
                name="spiceLevel"
                value={formData.spiceLevel}
                onChange={handleChange}
                className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white font-medium outline-none"
              >
                {SPICE_LEVELS.map((s) => (
                  <option key={s.label} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            {/* Preparation Time */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">
                Prep Time (Minutes)
              </label>
              <Input
                type="number"
                name="preparationTime"
                min="1"
                value={formData.preparationTime}
                onChange={handleChange}
                placeholder="20"
                error={errors.preparationTime}
              />
              {errors.preparationTime && (
                <p className="text-red-500 text-xs mt-1">{errors.preparationTime}</p>
              )}
            </div>
          </div>

          {/* Availability & Popularity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-white">
              <div>
                <p className="text-xs font-bold text-gray-700">Available for ordering</p>
                <p className="text-[11px] text-gray-400">Unavailable dishes are hidden from customers.</p>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, isAvailable: !formData.isAvailable })}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  formData.isAvailable ? 'bg-green-600' : 'bg-slate-300'
                }`}
                aria-label="Toggle availability"
              >
                <span
                  className={`w-5 h-5 bg-white rounded-full block shadow transition-transform ${
                    formData.isAvailable ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-white">
              <div>
                <p className="text-xs font-bold text-gray-700">Mark as popular dish</p>
                <p className="text-[11px] text-gray-400">Shows a Bestseller badge on your menu.</p>
              </div>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, isPopular: !formData.isPopular })}
                className={`w-11 h-6 rounded-full transition-colors relative p-0.5 ${
                  formData.isPopular ? 'bg-[#B4691F]' : 'bg-slate-300'
                }`}
                aria-label="Toggle popular dish"
              >
                <span
                  className={`w-5 h-5 bg-white rounded-full block shadow transition-transform ${
                    formData.isPopular ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-4 flex justify-end gap-3 border-t">
            <Link
              to="/restaurant/menu"
              className="text-xs font-bold text-gray-600 hover:text-gray-900 px-5 py-3 rounded-xl border border-gray-200 hover:bg-slate-50 transition"
            >
              Cancel
            </Link>

            <Button
              type="submit"
              disabled={saving}
              className="bg-[#4B1416] text-white text-xs sm:text-sm font-bold px-8 py-3 rounded-xl shadow-lg flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving Dish...' : isEditing ? 'Update Dish' : 'Publish Dish'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddEditDishPage;
