import React, { useState, useEffect } from 'react';
import { Store, Upload, Save, Clock, MapPin, Image as ImageIcon, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import getImageUrl from '../../utils/imageUrl';

const CUISINE_OPTIONS = [
  'Pizza',
  'Burger',
  'Sandwich',
  'Gujarati Thali',
  'Punjabi',
  'North Indian',
  'South Indian',
  'Chinese',
  'Biryani',
  'Desserts',
  'Beverages',
  'Fast Food',
  'Street Food',
  'Healthy',
];

const AHMEDABAD_AREAS = [
  'Navrangpura',
  'Bodakdev',
  'Satellite',
  'Maninagar',
  'Vastrapur',
  'Thaltej',
  'Bopal',
  'Prahladnagar',
  'CG Road',
  'Drive-in Road',
  'Gurukul',
  'Ellisbridge',
];

const createEmptyForm = () => ({
  name: '',
  description: '',
  cuisineType: [],
  phone: '',
  email: '',
  line1: '',
  line2: '',
  area: 'Navrangpura',
  city: 'Ahmedabad',
  pincode: '380009',
  openTime: '10:00',
  closeTime: '22:00',
  deliveryTime: '30-40 mins',
  minOrder: '150',
  deliveryFee: '30',
  isActive: true,
});

const RestaurantProfile = () => {
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState(createEmptyForm());
  const [logoFile, setLogoFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [coverPreview, setCoverPreview] = useState('');
  const [customCuisine, setCustomCuisine] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await restaurantService.getMyRestaurant();
        const r = res?.data || null;
        setRestaurant(r);

        if (r) {
          setFormData({
            name: r.name || '',
            description: r.description || '',
            cuisineType: Array.isArray(r.cuisineType) ? r.cuisineType : [],
            phone: r.phone || '',
            email: r.email || '',
            line1: r.address?.line1 || '',
            line2: r.address?.line2 || '',
            area: r.address?.area || 'Navrangpura',
            city: r.address?.city || 'Ahmedabad',
            pincode: r.address?.pincode || '',
            openTime: r.openingHours?.open || '10:00',
            closeTime: r.openingHours?.close || '22:00',
            deliveryTime: r.deliveryTime || '30-40 mins',
            minOrder: String(r.minOrder ?? 150),
            deliveryFee: String(r.deliveryFee ?? 30),
            isActive: r.isActive !== false,
          });
          setLogoPreview(getImageUrl(r.logo) || '');
          setCoverPreview(getImageUrl(r.coverImage) || '');
        }
      } catch (err) {
        setToast({ message: err?.message || 'Failed to fetch restaurant profile', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const toggleCuisine = (cuisine) => {
    setFormData((prev) => {
      const exists = prev.cuisineType.includes(cuisine);
      return {
        ...prev,
        cuisineType: exists
          ? prev.cuisineType.filter((item) => item !== cuisine)
          : [...prev.cuisineType, cuisine],
      };
    });
  };

  const addCustomCuisine = () => {
    const value = customCuisine.trim();
    if (!value) return;
    setFormData((prev) =>
      prev.cuisineType.includes(value)
        ? prev
        : { ...prev, cuisineType: [...prev.cuisineType, value] }
    );
    setCustomCuisine('');
  };

  const handleImageChange = (e, type) => {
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

    if (type === 'logo') {
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    } else {
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setToast({ message: 'Restaurant name is required', type: 'error' });
      return;
    }
    if (formData.cuisineType.length === 0) {
      setToast({ message: 'Select at least one cuisine type', type: 'error' });
      return;
    }
    if (!formData.line1.trim() || !formData.area.trim()) {
      setToast({ message: 'Street address and area are required', type: 'error' });
      return;
    }
    if (formData.phone && !/^[6-9]\d{9}$/.test(formData.phone)) {
      setToast({ message: 'Contact number must be a valid 10-digit Indian number', type: 'error' });
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        cuisineType: formData.cuisineType,
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        address: {
          line1: formData.line1.trim(),
          line2: formData.line2.trim(),
          area: formData.area.trim(),
          city: formData.city.trim() || 'Ahmedabad',
          pincode: formData.pincode.trim(),
        },
        openingHours: {
          open: formData.openTime,
          close: formData.closeTime,
        },
        deliveryTime: formData.deliveryTime,
        minOrder: Number(formData.minOrder) || 0,
        deliveryFee: Number(formData.deliveryFee) || 0,
        isActive: formData.isActive,
      };

      const response = restaurant?._id
        ? await restaurantService.update(restaurant._id, payload)
        : await restaurantService.create(payload);

      let saved = response?.data || response;

      // Images are uploaded through the dedicated multipart endpoint.
      if (logoFile || coverFile) {
        const imgForm = new FormData();
        if (logoFile) imgForm.append('logo', logoFile);
        if (coverFile) imgForm.append('coverImage', coverFile);
        const uploadRes = await restaurantService.uploadImages(imgForm);
        saved = uploadRes?.data || saved;
        setLogoFile(null);
        setCoverFile(null);
      }

      setRestaurant(saved);
      setLogoPreview(getImageUrl(saved?.logo) || logoPreview);
      setCoverPreview(getImageUrl(saved?.coverImage) || coverPreview);

      setToast({
        message: restaurant?._id
          ? 'Restaurant profile updated successfully!'
          : 'Restaurant registered! Your application is pending Super Admin approval.',
        type: 'success',
      });
    } catch (err) {
      setToast({ message: err?.message || 'Failed to save restaurant profile', type: 'error' });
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

  const approvalBanner = () => {
    if (!restaurant) {
      return (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-amber-900">No restaurant registered yet</p>
            <p className="text-xs text-amber-800 mt-0.5">
              Fill in the details below and submit. Your restaurant will be created with
              <strong> Pending Approval</strong> status until a Super Admin reviews it.
            </p>
          </div>
        </div>
      );
    }
    if (restaurant.isApproved) {
      return (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-green-900">Approved &amp; Live</p>
            <p className="text-xs text-green-800 mt-0.5">
              Your restaurant is visible to customers{restaurant.isActive ? '' : ' (currently closed for orders)'}.
            </p>
          </div>
        </div>
      );
    }
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
        <Clock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-amber-900">Pending Approval</p>
          <p className="text-xs text-amber-800 mt-0.5">
            Your registration has been received and is waiting for Super Admin verification.
            It will not appear publicly until approved.
          </p>
          {restaurant.rejectionReason && (
            <p className="text-xs text-red-700 mt-1 flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" /> Admin note: {restaurant.rejectionReason}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">
            {restaurant ? 'Restaurant Profile' : 'Register Your Restaurant'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Configure your restaurant's branding, contact information, hours, and delivery fees.
          </p>
        </div>

        {approvalBanner()}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Images Section */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-6">
            <h2 className="text-lg font-bold text-[#4B1416] border-b pb-3">Branding & Photos</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Logo Upload */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-gray-700">Restaurant Logo</label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                    {logoPreview ? (
                      <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      <Store className="w-8 h-8 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <input
                      type="file"
                      id="logoInput"
                      accept="image/*"
                      onChange={(e) => handleImageChange(e, 'logo')}
                      className="hidden"
                    />
                    <label
                      htmlFor="logoInput"
                      className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold text-[#4B1416] bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl transition"
                    >
                      <Upload className="w-3.5 h-3.5" /> Select Logo
                    </label>
                    <p className="text-[11px] text-gray-400 mt-1">Square ratio recommended (PNG/JPG)</p>
                  </div>
                </div>
              </div>

              {/* Cover Photo Upload */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-gray-700">Cover Header Photo</label>
                <div className="flex items-center gap-4">
                  <div className="w-32 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                    {coverPreview ? (
                      <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <input
                      type="file"
                      id="coverInput"
                      accept="image/*"
                      onChange={(e) => handleImageChange(e, 'cover')}
                      className="hidden"
                    />
                    <label
                      htmlFor="coverInput"
                      className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold text-[#4B1416] bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-xl transition"
                    >
                      <Upload className="w-3.5 h-3.5" /> Select Cover Photo
                    </label>
                    <p className="text-[11px] text-gray-400 mt-1">Wide banner ratio (16:9)</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Basic Info */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
            <h2 className="text-lg font-bold text-[#4B1416] border-b pb-3">Basic Information</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Restaurant Name *</label>
                <Input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Ahmedabad Pizza House"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Kitchen Contact Phone *</label>
                <Input
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="9876543210"
                  maxLength={10}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Cuisine Types * <span className="font-normal text-gray-400">(select one or more)</span>
              </label>
              <div className="flex flex-wrap gap-2 mt-1">
                {CUISINE_OPTIONS.map((cuisine) => {
                  const selected = formData.cuisineType.includes(cuisine);
                  return (
                    <button
                      key={cuisine}
                      type="button"
                      onClick={() => toggleCuisine(cuisine)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                        selected
                          ? 'bg-[#B4691F] text-white border-[#B4691F] shadow-sm'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {cuisine}
                    </button>
                  );
                })}
                {formData.cuisineType
                  .filter((cuisine) => !CUISINE_OPTIONS.includes(cuisine))
                  .map((cuisine) => (
                    <button
                      key={cuisine}
                      type="button"
                      onClick={() => toggleCuisine(cuisine)}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold border bg-[#B4691F] text-white border-[#B4691F]"
                    >
                      {cuisine} ✕
                    </button>
                  ))}
              </div>

              <div className="flex gap-2 mt-3">
                <Input
                  value={customCuisine}
                  onChange={(e) => setCustomCuisine(e.target.value)}
                  placeholder="Add another cuisine (e.g. Mughlai)"
                />
                <button
                  type="button"
                  onClick={addCustomCuisine}
                  className="text-xs font-bold text-[#4B1416] bg-slate-100 hover:bg-slate-200 px-4 rounded-xl transition whitespace-nowrap"
                >
                  Add
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
              <textarea
                name="description"
                rows={3}
                value={formData.description}
                onChange={handleChange}
                placeholder="Brief introduction to your kitchen, specialties and heritage..."
                className="w-full text-xs sm:text-sm p-3 rounded-xl border border-gray-200 outline-none focus:ring-1 focus:ring-[#4B1416]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Kitchen Email</label>
              <Input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="kitchen@example.com"
              />
            </div>
          </div>

          {/* Address Details */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
            <h2 className="text-lg font-bold text-[#4B1416] border-b pb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#B4691F]" /> Location &amp; Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Street / Building Address *</label>
                <Input
                  name="line1"
                  value={formData.line1}
                  onChange={handleChange}
                  placeholder="Shop No. 12, Sunrise Arcade"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Landmark / Locality Line</label>
                <Input
                  name="line2"
                  value={formData.line2}
                  onChange={handleChange}
                  placeholder="Opposite Municipal Market"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Area / Locality *</label>
                <select
                  name="area"
                  value={formData.area}
                  onChange={handleChange}
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-gray-200 bg-white font-medium outline-none focus:ring-1 focus:ring-[#4B1416]"
                >
                  {AHMEDABAD_AREAS.map((area) => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">City</label>
                <Input name="city" value={formData.city} onChange={handleChange} placeholder="Ahmedabad" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Pincode</label>
                <Input
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="380009"
                  maxLength={6}
                />
              </div>
            </div>
          </div>

          {/* Timing & Delivery Settings */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
            <h2 className="text-lg font-bold text-[#4B1416] border-b pb-3">Operational Settings</h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Opening Time</label>
                <Input type="time" name="openTime" value={formData.openTime} onChange={handleChange} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Closing Time</label>
                <Input type="time" name="closeTime" value={formData.closeTime} onChange={handleChange} />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Time</label>
                <Input
                  name="deliveryTime"
                  value={formData.deliveryTime}
                  onChange={handleChange}
                  placeholder="30-40 mins"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Min. Order (₹)</label>
                <Input
                  name="minOrder"
                  type="number"
                  min="0"
                  value={formData.minOrder}
                  onChange={handleChange}
                  placeholder="150"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Fee (₹)</label>
                <Input
                  name="deliveryFee"
                  type="number"
                  min="0"
                  value={formData.deliveryFee}
                  onChange={handleChange}
                  placeholder="30"
                />
              </div>
            </div>

            <div className="flex items-center pt-2">
              <input
                id="isActiveToggle"
                type="checkbox"
                name="isActive"
                checked={formData.isActive}
                onChange={handleChange}
                className="h-4 w-4 text-[#4B1416] focus:ring-[#B4691F] rounded"
              />
              <label htmlFor="isActiveToggle" className="ml-2 text-xs font-bold text-gray-700">
                Restaurant Currently Accepting Orders (Open)
              </label>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={saving}
              className="bg-[#4B1416] text-white text-xs sm:text-sm font-bold px-8 py-3 rounded-xl shadow-lg flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving
                ? 'Saving Profile...'
                : restaurant
                ? 'Save Restaurant Details'
                : 'Submit Registration'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RestaurantProfile;
