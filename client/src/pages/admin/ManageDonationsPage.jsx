import React, { useState, useEffect, useCallback } from 'react';
import {
  HeartHandshake,
  Eye,
  CheckCircle,
  Filter,
  RefreshCw,
  MapPin,
  Clock,
  User,
} from 'lucide-react';
import donationService from '../../services/donationService';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const DONATION_STATUSES = [
  { value: '', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'available', label: 'Available' },
  { value: 'claimed', label: 'Claimed' },
  { value: 'completed', label: 'Completed' },
  { value: 'expired', label: 'Expired' },
];

const ManageDonationsPage = () => {
  const [donations, setDonations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchDonations = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter) params.status = statusFilter;

      const res = await donationService.getAll(params);
      const data = res?.data || res;
      const list = Array.isArray(data) ? data : data?.donations || [];
      setDonations(list);
    } catch (err) {
      setToast({ message: 'Failed to retrieve food donations', type: 'error' });
      setDonations([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchDonations();
  }, [fetchDonations]);

  const handleUpdateStatus = async (id, status) => {
    try {
      setActionLoading(true);
      if (status === 'completed') {
        await donationService.complete(id);
      } else {
        await donationService.update(id, { status });
      }
      setToast({ message: `Donation marked as ${status}`, type: 'success' });
      setSelectedDonation(null);
      fetchDonations();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update donation status', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'available':
        return 'bg-green-50 text-green-700 border-green-200';
      case 'claimed':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'completed':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'expired':
        return 'bg-slate-100 text-gray-500 border-slate-200';
      default:
        return 'bg-yellow-50 text-yellow-800 border-yellow-200';
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Food for Everyone Logs</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Audit and supervise surplus food contributions, claims, and community distributions
            </p>
          </div>

          <button
            onClick={fetchDonations}
            className="self-start sm:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3.5 py-2 rounded-xl hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-500">Filter Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="text-xs py-2 px-3 rounded-xl border border-gray-200 bg-white font-medium outline-none"
            >
              {DONATION_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          <span className="text-xs text-gray-400 whitespace-nowrap">Total: {donations.length} Listings</span>
        </div>

        {/* Donations Table */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : donations.length > 0 ? (
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-gray-500 uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-4">Food Item</th>
                    <th className="py-3.5 px-4">Donor / Contact</th>
                    <th className="py-3.5 px-4">Quantity</th>
                    <th className="py-3.5 px-4">Area in Ahmedabad</th>
                    <th className="py-3.5 px-4">Available Till</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {donations.map((don) => (
                    <tr key={don._id} className="hover:bg-slate-50/60 transition">
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2.5 h-2.5 rounded-full ${
                              don.foodType === 'veg' ? 'bg-green-600' : 'bg-red-600'
                            }`}
                          />
                          <span className="font-bold text-gray-900">{don.foodName}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-gray-700 font-medium">
                        {don.contactName || don.donor?.name || 'Community Donor'}
                        <p className="text-[11px] text-gray-400">{don.contactPhone}</p>
                      </td>
                      <td className="py-4 px-4 font-bold text-[#4B1416]">
                        {don.quantity} {don.unit || 'plates'}
                      </td>
                      <td className="py-4 px-4 text-gray-600">
                        {don.pickupAddress?.area || 'Ahmedabad'}
                      </td>
                      <td className="py-4 px-4 text-gray-400 text-xs">
                        {don.availableTill
                          ? new Date(don.availableTill).toLocaleString('en-IN', {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })
                          : 'Same day'}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase border ${getStatusBadge(
                            don.status
                          )}`}
                        >
                          {don.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={() => setSelectedDonation(don)}
                          className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition"
                          title="View / Update Donation"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={HeartHandshake}
            title="No Donations Found"
            description="No surplus meal donations match your current filter."
          />
        )}
      </div>

      {/* Donation Detail Modal */}
      {selectedDonation && (
        <Modal
          isOpen={!!selectedDonation}
          onClose={() => setSelectedDonation(null)}
          title={`Donation: ${selectedDonation.foodName}`}
        >
          <div className="space-y-4 pt-2 text-xs sm:text-sm">
            <div className="bg-slate-50 p-4 rounded-2xl border space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Current Status</span>
                <span className="font-bold text-[#4B1416] uppercase tracking-wide">
                  {selectedDonation.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Food Quantity</span>
                <span className="font-extrabold text-[#B4691F]">
                  {selectedDonation.quantity} {selectedDonation.unit || 'plates'} (
                  {selectedDonation.foodType})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Pickup Address</span>
                <span className="text-gray-800 text-right">
                  {selectedDonation.pickupAddress?.line1}, {selectedDonation.pickupAddress?.area}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500 font-medium">Donor Contact</span>
                <span className="text-gray-800">
                  {selectedDonation.contactName} ({selectedDonation.contactPhone})
                </span>
              </div>
            </div>

            {selectedDonation.description && (
              <div>
                <span className="text-[11px] font-bold text-gray-400 uppercase">Food Description</span>
                <p className="text-xs text-gray-600 mt-0.5">{selectedDonation.description}</p>
              </div>
            )}

            {/* Admin Status Actions */}
            <div className="pt-3 border-t space-y-2">
              <span className="text-[11px] font-bold text-gray-400 uppercase block">
                Update Donation Status
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleUpdateStatus(selectedDonation._id, 'available')}
                  disabled={actionLoading}
                  className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                >
                  Mark Available
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedDonation._id, 'completed')}
                  disabled={actionLoading}
                  className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
                >
                  Mark Completed
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedDonation._id, 'expired')}
                  disabled={actionLoading}
                  className="bg-slate-200 hover:bg-slate-300 text-gray-700 text-xs font-bold px-4 py-2 rounded-xl transition"
                >
                  Mark Expired
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ManageDonationsPage;
