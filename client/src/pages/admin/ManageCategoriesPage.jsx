import React, { useState, useEffect } from 'react';
import { Layers, Plus, Edit2, Trash2, ArrowRight } from 'lucide-react';
import categoryService from '../../services/categoryService';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const INITIAL_FORM = {
  name: '',
  description: '',
  sortOrder: '0',
  emoji: '🍽️',
};

const ManageCategoriesPage = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [deleteId, setDeleteId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await categoryService.getAll();
      const data = res?.data || res;
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setToast({ message: 'Failed to fetch food categories', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingId(cat._id);
    setFormData({
      name: cat.name || '',
      description: cat.description || '',
      sortOrder: String(cat.sortOrder || 0),
      emoji: cat.emoji || '🍽️',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setToast({ message: 'Category name is required', type: 'error' });
      return;
    }

    try {
      setActionLoading(true);
      const payload = {
        name: formData.name,
        description: formData.description,
        sortOrder: Number(formData.sortOrder) || 0,
        emoji: formData.emoji,
      };

      if (editingId) {
        await categoryService.update(editingId, payload);
        setToast({ message: 'Category updated successfully', type: 'success' });
      } else {
        await categoryService.create(payload);
        setToast({ message: 'New category added', type: 'success' });
      }
      setModalOpen(false);
      fetchCategories();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to save category', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setActionLoading(true);
      await categoryService.delete(deleteId);
      setToast({ message: 'Category removed successfully', type: 'success' });
      setDeleteId(null);
      fetchCategories();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to delete category', type: 'error' });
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
        isOpen={!!deleteId}
        title="Delete Category?"
        message="Are you sure you want to remove this food category? Associated dishes may lose their category link."
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Manage Categories</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Configure food taxonomy, cuisine classifications, and display ordering
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="self-start sm:self-auto bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow flex items-center gap-2 transition"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </div>

        {/* Category Cards Grid */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : categories.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between space-y-4 hover:shadow-md transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl filter drop-shadow">{cat.emoji || '🍽️'}</span>
                    <span className="text-[11px] font-bold text-gray-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      Order: {cat.sortOrder ?? 0}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-base text-[#4B1416]">{cat.name}</h3>
                  <p className="text-xs text-gray-500 line-clamp-2">
                    {cat.description || 'Appetizing selection of culinary options.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3 text-xs font-semibold">
                  <button
                    onClick={() => openEditModal(cat)}
                    className="text-gray-600 hover:text-[#4B1416] flex items-center gap-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => setDeleteId(cat._id)}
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
            icon={Layers}
            title="No Categories Configured"
            description="Add categories so restaurants can organize their dishes."
            actionText="Add First Category"
            onAction={openAddModal}
          />
        )}
      </div>

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingId ? 'Edit Category' : 'Add New Category'}
        >
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">Category Name *</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Gujarati Thali, Biryani"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Emoji Icon</label>
                <Input
                  value={formData.emoji}
                  onChange={(e) => setFormData({ ...formData, emoji: e.target.value })}
                  placeholder="🍛"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Short description for display..."
                className="w-full text-xs p-3 rounded-xl border border-gray-200 outline-none focus:ring-1 focus:ring-[#4B1416]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Display Sort Order</label>
              <Input
                type="number"
                value={formData.sortOrder}
                onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
                placeholder="0"
              />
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
                {actionLoading ? 'Saving...' : editingId ? 'Update Category' : 'Add Category'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default ManageCategoriesPage;
