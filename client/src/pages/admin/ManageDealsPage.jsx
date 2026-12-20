import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Tag,
  Clock,
  Store,
  UtensilsCrossed,
  Loader2,
  RefreshCw,
  Calendar,
} from 'lucide-react';
import loyaltyService from '../../services/loyaltyService';
import restaurantService from '../../services/restaurantService';
import dishService from '../../services/dishService';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import Modal from '../../components/common/Modal';
import Input from '../../components/common/Input';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import getImageUrl from '../../utils/imageUrl';

const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN')}`;
const formatDate = (v) =>
  v ? new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const toInputDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
};

const emptyForm = () => ({
  title: '',
  description: '',
  restaurant: '',
  dish: '',
  dealPrice: '',
  startDate: toInputDate(new Date()),
  endDate: toInputDate(new Date(Date.now() + 24 * 60 * 60 * 1000)),
  isActive: true,
});

const ManageDealsPage = () => {
  const [deals, setDeals] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [dealRes, restaurantRes] = await Promise.allSettled([
        loyaltyService.getAdminDeals({ limit: 50 }),
        restaurantService.getAll({ limit: 100 }),
      ]);

      if (dealRes.status === 'fulfilled') {
        const payload = dealRes.value?.data || dealRes.value;
        setDeals(payload?.deals || []);
      }
      if (restaurantRes.status === 'fulfilled') {
        const payload = restaurantRes.value?.data || restaurantRes.value;
        setRestaurants(payload?.restaurants || payload || []);
      }
    } catch (error) {
      setToast({ message: error?.message || 'Failed to load deals', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadDishes = async (restaurantId) => {
    if (!restaurantId) {
      setDishes([]);
      return;
    }
    try {
      const res = await dishService.getByRestaurant(restaurantId);
      const payload = res?.data || res;
      const list = payload?.dishes || (Array.isArray(payload) ? payload : []);
      setDishes(list);
    } catch (error) {
      setDishes([]);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setDishes([]);
    setModalOpen(true);
  };

  const openEdit = async (deal) => {
    setEditing(deal);
    setForm({
      title: deal.title || '',
      description: deal.description || '',
      restaurant: deal.restaurant?._id || '',
      dish: deal.dish?._id || '',
      dealPrice: deal.dealPrice ?? '',
      startDate: toInputDate(deal.startDate),
      endDate: toInputDate(deal.endDate),
      isActive: Boolean(deal.isActive),
    });
    await loadDishes(deal.restaurant?._id);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.restaurant || !form.dish || !form.dealPrice) {
      setToast({ message: 'Title, restaurant, dish and deal price are required', type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description,
        dealPrice: Number(form.dealPrice),
        startDate: form.startDate,
        endDate: form.endDate,
        isActive: form.isActive,
        ...(editing ? {} : { restaurant: form.restaurant, dish: form.dish }),
      };

      const res = editing
        ? await loyaltyService.updateDeal(editing._id, payload)
        : await loyaltyService.createDeal(payload);

      setToast({ message: res?.message || 'Deal saved', type: 'success' });
      setModalOpen(false);
      await load();
    } catch (error) {
      setToast({ message: error?.message || 'Could not save the deal', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await loyaltyService.deleteDeal(deleteTarget._id);
      setToast({ message: 'Deal deleted', type: 'success' });
      setDeleteTarget(null);
      await load();
    } catch (error) {
      setToast({ message: error?.message || 'Could not delete the deal', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const selectedDish = dishes.find((d) => d._id === form.dish);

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

      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Deal of the Day</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Publish daily deals from real restaurants and dishes across BiteRush
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-white border border-gray-200 px-3 py-2 rounded-xl hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs font-bold px-4 py-2.5 rounded-xl"
            >
              <Plus className="w-4 h-4" /> New Deal
            </button>
          </div>
        </div>

        {deals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {deals.map((deal) => {
              const expired = new Date(deal.endDate) < new Date();
              return (
                <div
                  key={deal._id}
                  className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
                >
                  <div className="flex">
                    <div className="w-32 h-32 bg-slate-100 shrink-0">
                      {getImageUrl(deal.dish?.image) ? (
                        <img
                          src={getImageUrl(deal.dish.image)}
                          alt={deal.dish.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <UtensilsCrossed className="w-7 h-7 text-slate-300" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 p-4 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#4B1416] truncate">{deal.title}</h3>
                          <p className="text-[11px] text-gray-400 truncate">
                            {deal.restaurant?.name} · {deal.dish?.name}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            deal.isActive && !expired
                              ? 'bg-green-50 text-green-700 border-green-200'
                              : expired
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          {expired ? 'Expired' : deal.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-base font-black text-[#4B1416]">{money(deal.dealPrice)}</span>
                        <span className="text-xs text-gray-400 line-through">{money(deal.originalPrice)}</span>
                        <span className="text-[10px] font-bold text-green-700 bg-green-50 border border-green-200 px-1.5 py-0.5 rounded">
                          {deal.discountPercent}% off
                        </span>
                      </div>

                      <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formatDate(deal.startDate)} – {formatDate(deal.endDate)}
                      </p>

                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(deal)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 text-gray-700 hover:border-[#B4691F] hover:text-[#8E4E14]"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(deal)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm py-16 text-center space-y-3">
            <Tag className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-gray-600">No deals created yet</p>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              Create your first Deal of the Day to show it on the homepage and the offers page.
            </p>
            <button type="button" onClick={openCreate} className="btn-primary">
              Create a Deal
            </button>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Deal' : 'Create Deal of the Day'}
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">Deal title *</label>
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Today's Special — Gujarati Thali"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">Description</label>
            <Input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short line shown under the title"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Restaurant *</label>
              <select
                value={form.restaurant}
                disabled={Boolean(editing)}
                onChange={async (e) => {
                  const value = e.target.value;
                  setForm({ ...form, restaurant: value, dish: '' });
                  await loadDishes(value);
                }}
                className="input-field !py-2 text-xs disabled:bg-slate-100"
              >
                <option value="">Select a restaurant</option>
                {restaurants.map((restaurant) => (
                  <option key={restaurant._id} value={restaurant._id}>
                    {restaurant.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Dish *</label>
              <select
                value={form.dish}
                disabled={Boolean(editing) || !form.restaurant}
                onChange={(e) => setForm({ ...form, dish: e.target.value })}
                className="input-field !py-2 text-xs disabled:bg-slate-100"
              >
                <option value="">Select a dish</option>
                {dishes.map((dish) => (
                  <option key={dish._id} value={dish._id}>
                    {dish.name} — ₹{dish.discountedPrice || dish.price}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Deal price (₹) *</label>
              <Input
                type="number"
                min="1"
                value={form.dealPrice}
                onChange={(e) => setForm({ ...form, dealPrice: e.target.value })}
                placeholder={selectedDish ? String(selectedDish.price) : '199'}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Starts</label>
              <Input
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-700 mb-1">Ends</label>
              <Input
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
          </div>

          {selectedDish && form.dealPrice && Number(form.dealPrice) < Number(selectedDish.discountedPrice || selectedDish.price) && (
            <div className="rounded-xl bg-green-50 border border-green-200 px-3 py-2 text-[11px] text-green-800 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Customers save {money((selectedDish.discountedPrice || selectedDish.price) - Number(form.dealPrice))} (
              {Math.round(
                (( (selectedDish.discountedPrice || selectedDish.price) - Number(form.dealPrice)) /
                  (selectedDish.discountedPrice || selectedDish.price)) *
                  100
              )}
              %) on this dish.
            </div>
          )}

          {editing && (
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-gray-300 text-[#B4691F]"
              />
              Deal is active
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#4B1416] text-white text-xs font-bold disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Store className="w-3.5 h-3.5" />}
              {editing ? 'Save Changes' : 'Publish Deal'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Deal"
        message={`Delete "${deleteTarget?.title || ''}"? Customers will no longer see it on the storefront.`}
        confirmLabel="Delete"
        variant="danger"
        loading={saving}
      />
    </div>
  );
};

export default ManageDealsPage;
