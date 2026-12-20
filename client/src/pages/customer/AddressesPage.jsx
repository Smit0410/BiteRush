import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Plus,
  Home,
  Briefcase,
  Building,
  Edit2,
  Trash2,
  CheckCircle,
  Star,
} from 'lucide-react';
import userService from '../../services/userService';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const INITIAL_FORM = {
  label: 'Home',
  line1: '',
  line2: '',
  area: 'Bodakdev',
  city: 'Ahmedabad',
  pincode: '380054',
  landmark: '',
  isDefault: false,
};

const AddressesPage = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [deleteId, setDeleteId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const res = await userService.getAddresses();
      const data = res?.data || res;
      setAddresses(Array.isArray(data) ? data : []);
    } catch (err) {
      setToast({ message: 'Failed to fetch addresses', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEditModal = (addr) => {
    setEditingId(addr._id);
    setFormData({
      label: addr.label || 'Home',
      line1: addr.line1 || '',
      line2: addr.line2 || '',
      area: addr.area || '',
      city: addr.city || 'Ahmedabad',
      pincode: addr.pincode || '',
      landmark: addr.landmark || '',
      isDefault: !!addr.isDefault,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.line1.trim() || !formData.area.trim()) {
      setToast({ message: 'Address line and area are required', type: 'error' });
      return;
    }

    try {
      setActionLoading(true);
      if (editingId) {
        await userService.updateAddress(editingId, formData);
        setToast({ message: 'Address updated successfully', type: 'success' });
      } else {
        await userService.addAddress(formData);
        setToast({ message: 'New address added', type: 'success' });
      }
      setModalOpen(false);
      fetchAddresses();
    } catch (err) {
      setToast({ message: err?.message || 'Operation failed', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      setActionLoading(true);
      await userService.deleteAddress(deleteId);
      setToast({ message: 'Address deleted successfully', type: 'success' });
      setDeleteId(null);
      fetchAddresses();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to delete address', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const getLabelIcon = (label) => {
    switch (label?.toLowerCase()) {
      case 'home':
        return Home;
      case 'work':
        return Briefcase;
      default:
        return Building;
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deleteId}
        title="Delete Address?"
        message="Are you sure you want to permanently remove this address?"
        confirmText="Yes, Delete"
        cancelText="Cancel"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Saved Addresses</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Manage your delivery locations for faster checkout in Ahmedabad
            </p>
          </div>

          <button
            onClick={openAddModal}
            className="self-start sm:self-auto bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow flex items-center gap-2 transition"
          >
            <Plus className="w-4 h-4" /> Add New Address
          </button>
        </div>

        {/* Address Cards Grid */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : addresses.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {addresses.map((addr) => {
              const IconComp = getLabelIcon(addr.label);
              return (
                <div
                  key={addr._id}
                  className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between space-y-4 hover:shadow-md transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#4B1416] flex items-center justify-center">
                          <IconComp className="w-4 h-4 text-[#B4691F]" />
                        </div>
                        <span className="font-bold text-sm text-[#4B1416]">{addr.label}</span>
                      </div>

                      {addr.isDefault && (
                        <span className="text-[11px] font-bold text-green-700 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> Default
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-gray-600 leading-relaxed">
                      {addr.line1}
                      {addr.line2 && `, ${addr.line2}`}
                      <br />
                      {addr.area}, {addr.city} {addr.pincode && `- ${addr.pincode}`}
                    </p>

                    {addr.landmark && (
                      <p className="text-[11px] text-gray-400">
                        <strong>Landmark:</strong> {addr.landmark}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3 text-xs font-semibold">
                    <button
                      onClick={() => openEditModal(addr)}
                      className="text-gray-600 hover:text-[#4B1416] flex items-center gap-1 p-1"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => setDeleteId(addr._id)}
                      className="text-red-500 hover:text-red-700 flex items-center gap-1 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={MapPin}
            title="No Saved Addresses"
            description="Add your home, office, or other locations for seamless ordering."
            actionText="Add First Address"
            onAction={openAddModal}
          />
        )}
      </div>

      {/* Add / Edit Address Modal */}
      {modalOpen && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingId ? 'Edit Address' : 'Add New Address'}
        >
          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Address Label</label>
              <div className="grid grid-cols-3 gap-2">
                {['Home', 'Work', 'Other'].map((lbl) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => setFormData({ ...formData, label: lbl })}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      formData.label === lbl
                        ? 'bg-[#4B1416] text-white border-[#4B1416]'
                        : 'border-gray-200 text-gray-700 hover:bg-slate-50'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Flat / Building / Street *</label>
              <Input
                value={formData.line1}
                onChange={(e) => setFormData({ ...formData, line1: e.target.value })}
                placeholder="e.g. 402, Shivalik High Street"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Area / Locality *</label>
              <Input
                value={formData.area}
                onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                placeholder="e.g. Bodakdev, Satellite, Vastrapur"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Landmark</label>
                <Input
                  value={formData.landmark}
                  onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                  placeholder="e.g. Near ISKCON Temple"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Pincode</label>
                <Input
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                  placeholder="380054"
                />
              </div>
            </div>

            <div className="flex items-center pt-1">
              <input
                id="isDefault"
                type="checkbox"
                checked={formData.isDefault}
                onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                className="h-4 w-4 text-[#4B1416] focus:ring-[#B4691F] rounded"
              />
              <label htmlFor="isDefault" className="ml-2 text-xs font-medium text-gray-700">
                Set as default delivery address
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
                {actionLoading ? 'Saving...' : editingId ? 'Update Address' : 'Add Address'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default AddressesPage;
