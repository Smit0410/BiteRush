import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Bike,
  CheckCircle,
  Ban,
  Search,
  Filter,
  Package,
  Phone,
  Power,
  RefreshCw,
} from 'lucide-react';
import deliveryService from '../../services/deliveryService';
import Pagination from '../../components/common/Pagination';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const ManageDeliveryPartnersPage = () => {
  const [partners, setPartners] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [approveId, setApproveId] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchPartners = useCallback(async () => {
    try {
      setLoading(true);
      const res = await deliveryService.getAll({ page, limit: 10 });
      const data = res?.data || res;

      const list = data?.partners || (Array.isArray(data) ? data : []);
      setPartners(list);
      setTotal(data?.total || list.length);
      setTotalPages(data?.pages || Math.ceil(list.length / 10) || 1);
    } catch (err) {
      setToast({ message: 'Failed to retrieve delivery partner fleet', type: 'error' });
      setPartners([]);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchPartners();
  }, [fetchPartners]);

  const handleApprovePartner = async () => {
    if (!approveId) return;
    try {
      setActionLoading(true);
      await deliveryService.approve(approveId);
      setToast({ message: 'Delivery partner approved to take deliveries', type: 'success' });
      setApproveId(null);
      fetchPartners();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to approve delivery partner', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Approve Dialog */}
      <ConfirmDialog
        isOpen={!!approveId}
        title="Approve Delivery Partner?"
        message="This will enable the rider to switch online and receive delivery tasks in Ahmedabad."
        confirmText="Yes, Approve"
        cancelText="Cancel"
        onConfirm={handleApprovePartner}
        onCancel={() => setApproveId(null)}
      />

      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Delivery Fleet Management</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Monitor active riders, online duty statuses, and vehicle verifications
            </p>
          </div>

          <button
            onClick={fetchPartners}
            className="self-start sm:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3.5 py-2 rounded-xl hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {/* Partners Table */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : partners.length > 0 ? (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-gray-500 uppercase tracking-wider text-[11px]">
                      <th className="py-3.5 px-4">Partner Name</th>
                      <th className="py-3.5 px-4">Phone</th>
                      <th className="py-3.5 px-4">Vehicle Details</th>
                      <th className="py-3.5 px-4">Approval</th>
                      <th className="py-3.5 px-4">Duty Status</th>
                      <th className="py-3.5 px-4">Total Drops</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {partners.map((partner) => (
                      <tr key={partner._id} className="hover:bg-slate-50/60 transition">
                        <td className="py-4 px-4 font-bold text-gray-900">
                          {partner.user?.name || 'Rider'}
                        </td>
                        <td className="py-4 px-4 text-gray-600 font-medium">
                          {partner.user?.phone || 'N/A'}
                        </td>
                        <td className="py-4 px-4 text-gray-700 capitalize">
                          {partner.vehicleType || 'Motorcycle'}{' '}
                          <span className="font-mono text-xs text-gray-400">
                            ({partner.vehicleNumber || 'GJ-01'})
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          {(() => {
                            const status = partner.verificationStatus || (partner.isApproved ? 'approved' : 'pending');
                            const styles = {
                              approved: 'bg-green-50 text-green-700 border-green-200',
                              under_review: 'bg-blue-50 text-blue-800 border-blue-200',
                              rejected: 'bg-red-50 text-red-700 border-red-200',
                              resubmission_required: 'bg-orange-50 text-orange-800 border-orange-300',
                              pending: 'bg-amber-50 text-amber-700 border-amber-200',
                            };
                            return (
                              <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase border ${styles[status] || styles.pending}`}>
                                {status.replace('_', ' ')}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${
                              partner.isOnline
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : 'bg-slate-100 text-gray-500'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                partner.isOnline ? 'bg-green-600 animate-pulse' : 'bg-gray-400'
                              }`}
                            />
                            {partner.isOnline ? 'Online' : 'Offline'}
                          </span>
                        </td>
                        <td className="py-4 px-4 font-extrabold text-[#4B1416]">
                          {partner.totalDeliveries || 0}
                        </td>
                        <td className="py-4 px-4 text-right">
                          {!partner.isApproved && (
                            <Link
                              to="/admin/delivery-approvals"
                              className="inline-block bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition"
                            >
                              Review
                            </Link>
                          )}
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
            icon={Bike}
            title="No Delivery Partners Found"
            description="Delivery partners registered on BiteRush will be listed here."
          />
        )}
      </div>
    </div>
  );
};

export default ManageDeliveryPartnersPage;
