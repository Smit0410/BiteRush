import React, { useState, useEffect } from 'react';
import { Tag, Plus, Edit2, Trash2, Calendar, IndianRupee, Sparkles } from 'lucide-react';
import couponService from '../../services/couponService';
import restaurantService from '../../services/restaurantService';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const INITIAL_COUPON_FORM = {
  code: '',
  title: '',
  description: '',
  discountType: 'percentage', // 'percentage' | 'fixed'
  discountValue: '',
  minOrderAmount: '149',
  maxDiscount: '100',
  expiryDate: '',
  isActive: true,
};

const RestaurantOffersPage = () => {
  const [coupons, setCoupons] = useState([]);
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_COUPON_FORM);
  const [deleteId, setDeleteId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchOffers = async () => {
    try {
      setLoading(true);
      const [rRes, cRes] = await Promise.allSettled([
        restaurantService.getMyRestaurant(),
        couponService.getAll(),
      ]);

      let restId = null;
      if (rRes.status === 'fulfilled') {
        const rData = rRes.value?.data || rRes.value;
        setRestaurant(rData);
        restId = rData?._id;
      }

      if (cRes.status === 'fulfilled') {
        const cData = cRes.value?.data || cRes.value;
        const allCoupons = Array.isArray(cData) ? cData : [];
        // If restaurant-specific coupons exist, filter by restaurant or show created
        setCoupons(allCoupons);
      }
    } catch (err) {
      setToast({ message: 'Failed to fetch restaurant coupons', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData(INITIAL_COUPON_FORM);
    setModalOpen(true);
  };

  const openEditModal = (c) => {
    setEditingId(c._id);
    setFormData({
      code: c.code || '',
      title: c.title || '',
      description: c.description || '',
      discountType: c.discountType || 'percentage',
      discountValue: String(c.discountValue || ''),
      minOrderAmount: String(c.minOrderAmount || '149'),
      maxDiscount: c.maxDiscount ? String(c.maxDiscount) : '',
      expiryDate: c.expiryDate ? c.expiryDate.split('T')[0] : '',
      isActive: c.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.discountValue) {
      setToast({ message: 'Coupon code and discount value are required', type: 'error' });
      return;
    }

    try {
      setActionLoading(true);
      const payload = {
        code: formData.code.toUpperCase().trim(),
        title: formData.title || `${formData.discountValue}${formData.discountType === 'percentage' ? '%' : '₹'} OFF`,
        description: formData.description,
        discountType: formData.discountType,
        discountValue: Number(formData.discountValue),
        minOrderAmount: Number(formData.minOrderAmount) || 0,
        maxDiscount: formData.maxDiscount ? Number(formData.maxDiscount) : null,
        expiryDate: formData.expiryDate ? new Date(formData.expiryDate).toISOString() : new Date(Date.now() + 30 * 86400000).toISOString(),
        isActive: formData.isActive,
        restaurant: restaurant?._id,
      };

      if (editingId) {
        await couponService.update(editingId, payload);
        setToast({ message: 'Coupon updated successfully', type: 'success' });
      } else {
        await couponService.create(payload);
        setToast({ message: 'New coupon created successfully', type: 'success' });
      }

      setModalOpen(false);
      fetchOffers();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to save coupon', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setActionLoading(true);
      await couponService.delete(deleteId);
      setToast({ message: 'Coupon deleted', type: 'success' });
      setDeleteId(null);
      fetchOffers();
    } catch (err) {
      setToast({ message: 'Failed to delete coupon', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete Coupon?"
        message="Are you sure you want to remove this discount coupon?"
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Restaurant Offers & Deals</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Create promotional discount codes for your customers
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="self-start sm:self-auto bg-[#B4691F] hover:bg-[#8E4E14] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow flex items-center gap-2 transition"
          >
            <Plus className="w-4 h-4" /> Create Coupon
          </button>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : coupons.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coupons.map((coupon) => (
              <div
                key={coupon._id}
                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between space-y-4 hover:shadow-md transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-base text-[#4B1416] bg-amber-50 px-3 py-1 rounded-xl border border-amber-100">
                      {coupon.code}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        coupon.isActive
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : 'bg-slate-100 text-gray-400'
                      }`}
                    >
                      {coupon.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-gray-900">{coupon.title}</h3>
                    <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{coupon.description}</p>
                  </div>

                  <div className="text-xs text-gray-600 space-y-1 pt-1">
                    <p>
                      <strong>Discount:</strong>{' '}
                      {coupon.discountType === 'percentage'
                        ? `${coupon.discountValue}%`
                        : `₹${coupon.discountValue}`}
                    </p>
                    <p>
                      <strong>Min Order:</strong> ₹{coupon.minOrderAmount || 0}
                    </p>
                    {coupon.expiryDate && (
                      <p className="text-gray-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Exp: {new Date(coupon.expiryDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3 text-xs font-semibold">
                  <button
                    onClick={() => openEditModal(coupon)}
                    className="text-gray-600 hover:text-[#4B1416] flex items-center gap-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => setDeleteId(coupon._id)}
                    className="text-red-500 hover:text-red-700 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Tag}
            title="No coupons yet"
            description="Create attractive offers to boost restaurant orders during lunch and dinner rushes."
            actionText="Create Coupon"
            onAction={openAddModal}
          />
        )}
      </div>

      {/* Create / Edit Coupon Modal */}
      {modalOpen && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingId ? 'Edit Promo Coupon' : 'Create New Coupon'}
        >
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Coupon Code *</label>
              <Input
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g. WELCOME50, WEEKEND20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Discount Type</label>
                <select
                  value={formData.discountType}
                  onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                  className="w-full text-xs p-2.5 rounded-xl border border-gray-200 bg-white"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Discount Value *</label>
                <Input
                  type="number"
                  value={formData.discountValue}
                  onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                  placeholder="20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Min Order Amount (₹)</label>
                <Input
                  type="number"
                  value={formData.minOrderAmount}
                  onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                  placeholder="149"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Max Discount (₹)</label>
                <Input
                  type="number"
                  value={formData.maxDiscount}
                  onChange={(e) => setFormData({ ...formData, maxDiscount: e.target.value })}
                  placeholder="100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Expiry Date</label>
              <Input
                type="date"
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
              />
            </div>

            <div className="flex items-center pt-1">
              <input
                id="isCouponActive"
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="h-4 w-4 text-[#4B1416] focus:ring-[#B4691F] rounded"
              />
              <label htmlFor="isCouponActive" className="ml-2 text-xs font-medium text-gray-700">
                Coupon is active and available for use
              </label>
            </div>

            <div className="pt-4 flex justify-end gap-2 border-t">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setModalOpen(false)}
                className="text-xs px-4 py-2"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={actionLoading}
                className="bg-[#4B1416] text-white text-xs px-5 py-2 rounded-xl"
              >
                {actionLoading ? 'Saving...' : editingId ? 'Update Coupon' : 'Create Coupon'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default RestaurantOffersPage;
