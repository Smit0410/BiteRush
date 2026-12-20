import { useState } from 'react';
import { Upload, X, Check, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import donationService from '../../services/donationService';
import { useToast } from '../common/Toast';
import Button from '../common/Button';
import Input from '../common/Input';
import getImageUrl from '../../utils/imageUrl';

const DonationForm = ({ onSuccess }) => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [formData, setFormData] = useState({
    foodName: '',
    description: '',
    quantity: '',
    unit: 'plates',
    foodType: 'veg',
    line1: '',
    area: '',
    city: 'Ahmedabad',
    pincode: '',
    availableFrom: '',
    availableTill: '',
    contactName: user?.name || '',
    contactPhone: user?.phone || '',
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        addToast('Image size should be less than 5MB', 'error');
        return;
      }
      setImageFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const validate = () => {
    const errs = {};
    if (!formData.foodName.trim()) errs.foodName = 'Food name is required';
    if (!formData.quantity || Number(formData.quantity) <= 0) {
      errs.quantity = 'Please enter a valid quantity';
    }
    if (!formData.line1.trim()) errs.line1 = 'Address line is required';
    if (!formData.area.trim()) errs.area = 'Area/Locality is required';
    if (!formData.availableFrom) errs.availableFrom = 'Available from date/time is required';
    if (!formData.availableTill) errs.availableTill = 'Available till date/time is required';
    if (formData.availableFrom && formData.availableTill && new Date(formData.availableFrom) >= new Date(formData.availableTill)) {
      errs.availableTill = 'Available till must be after available from';
    }
    if (!formData.contactName.trim()) errs.contactName = 'Contact name is required';
    if (!formData.contactPhone.trim()) {
      errs.contactPhone = 'Contact phone is required';
    } else if (!/^\d{10}$/.test(formData.contactPhone.trim())) {
      errs.contactPhone = 'Please enter a valid 10-digit phone number';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      addToast('Please fill all required fields correctly', 'warning');
      return;
    }

    setLoading(true);
    try {
      const payload = new FormData();
      payload.append('foodName', formData.foodName);
      payload.append('description', formData.description);
      payload.append('quantity', formData.quantity);
      payload.append('unit', formData.unit);
      payload.append('foodType', formData.foodType);

      const pickupAddressObj = {
        line1: formData.line1,
        area: formData.area,
        city: formData.city,
        pincode: formData.pincode,
      };
      payload.append('pickupAddress', JSON.stringify(pickupAddressObj));

      payload.append('availableFrom', new Date(formData.availableFrom).toISOString());
      payload.append('availableTill', new Date(formData.availableTill).toISOString());
      payload.append('contactName', formData.contactName);
      payload.append('contactPhone', formData.contactPhone);

      if (imageFile) {
        payload.append('image', imageFile);
      }

      await donationService.create(payload);
      addToast('Food donation submitted successfully! Thank you for sharing kindness.', 'success');

      // Reset form
      setFormData({
        foodName: '',
        description: '',
        quantity: '',
        unit: 'plates',
        foodType: 'veg',
        line1: '',
        area: '',
        city: 'Ahmedabad',
        pincode: '',
        availableFrom: '',
        availableTill: '',
        contactName: user?.name || '',
        contactPhone: user?.phone || '',
      });
      removeImage();

      onSuccess?.();
    } catch (err) {
      addToast(err?.message || 'Failed to submit food donation', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card p-6 sm:p-8 border border-gray-100 bg-white space-y-6">
      <div className="border-b border-gray-100 pb-4">
        <h3 className="text-xl font-bold text-primary">Donate Surplus Food</h3>
        <p className="text-sm text-gray-500 mt-1">
          Share fresh edible food with nearby communities and prevent food waste.
        </p>
      </div>

      {/* Basic details */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Food Information</h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Food Name *"
            name="foodName"
            value={formData.foodName}
            onChange={handleChange}
            placeholder="e.g. Steamed Rice & Dal Combo"
            error={errors.foodName}
          />

          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Quantity *"
              name="quantity"
              type="number"
              min="1"
              value={formData.quantity}
              onChange={handleChange}
              placeholder="e.g. 15"
              error={errors.quantity}
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Unit</label>
              <select
                name="unit"
                value={formData.unit}
                onChange={handleChange}
                className="input-field bg-white"
              >
                <option value="plates">Plates</option>
                <option value="kg">Kilograms (kg)</option>
                <option value="packets">Packets</option>
                <option value="litres">Litres</option>
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Food Type *</label>
          <div className="flex gap-4">
            {['veg', 'non-veg', 'both'].map((type) => (
              <label key={type} className="flex items-center gap-2 cursor-pointer capitalize text-sm font-medium text-gray-700">
                <input
                  type="radio"
                  name="foodType"
                  value={type}
                  checked={formData.foodType === type}
                  onChange={handleChange}
                  className="w-4 h-4 text-secondary focus:ring-secondary"
                />
                <span>{type}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Description & Shelf Life</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={3}
            placeholder="Describe the items, preparation time, and best consumed by guidance..."
            className="input-field"
          />
        </div>
      </div>

      {/* Timing */}
      <div className="space-y-4 pt-4 border-t border-gray-100">
        <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Availability Window</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Available From *"
            name="availableFrom"
            type="datetime-local"
            value={formData.availableFrom}
            onChange={handleChange}
            error={errors.availableFrom}
          />
          <Input
            label="Available Till *"
            name="availableTill"
            type="datetime-local"
            value={formData.availableTill}
            onChange={handleChange}
            error={errors.availableTill}
          />
        </div>
      </div>

      {/* Pickup Address */}
      <div className="space-y-4 pt-4 border-t border-gray-100">
        <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Pickup Location</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Address Line 1 *"
            name="line1"
            value={formData.line1}
            onChange={handleChange}
            placeholder="Flat/House No., Building Name, Street"
            error={errors.line1}
          />
          <Input
            label="Area / Landmark *"
            name="area"
            value={formData.area}
            onChange={handleChange}
            placeholder="e.g. Navrangpura, Vastrapur, Bodakdev"
            error={errors.area}
          />
          <Input
            label="City"
            name="city"
            value={formData.city}
            onChange={handleChange}
            disabled
          />
          <Input
            label="Pincode"
            name="pincode"
            value={formData.pincode}
            onChange={handleChange}
            placeholder="e.g. 380009"
          />
        </div>
      </div>

      {/* Contact Details */}
      <div className="space-y-4 pt-4 border-t border-gray-100">
        <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Contact Person</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Contact Name *"
            name="contactName"
            value={formData.contactName}
            onChange={handleChange}
            error={errors.contactName}
          />
          <Input
            label="Contact Phone *"
            name="contactPhone"
            value={formData.contactPhone}
            onChange={handleChange}
            placeholder="10 digit mobile number"
            error={errors.contactPhone}
          />
        </div>
      </div>

      {/* Image Upload */}
      <div className="space-y-2 pt-4 border-t border-gray-100">
        <label className="block text-sm font-medium text-gray-700">Food Image (Optional)</label>
        {imagePreview ? (
          <div className="relative w-40 h-32 rounded-xl overflow-hidden border border-gray-200">
            <img src={getImageUrl(imagePreview)} alt="Preview" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={removeImage}
              className="absolute top-2 right-2 p-1 bg-black/60 hover:bg-black text-white rounded-full transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 hover:border-secondary rounded-2xl cursor-pointer bg-gray-50/50 hover:bg-secondary/5 transition-all">
            <Upload className="w-8 h-8 text-gray-400 mb-2" />
            <span className="text-xs font-semibold text-gray-600">Click to upload food photo</span>
            <span className="text-[11px] text-gray-400 mt-0.5">PNG, JPG, WebP up to 5MB</span>
            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
          </label>
        )}
      </div>

      {/* Submit Button */}
      <div className="pt-4 border-t border-gray-100 flex justify-end">
        <Button type="submit" loading={loading} className="!px-8 !py-3.5">
          Submit Food Donation
        </Button>
      </div>
    </form>
  );
};

export default DonationForm;
