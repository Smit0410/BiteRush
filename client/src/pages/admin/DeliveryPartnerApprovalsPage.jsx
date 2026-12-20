import React, { useState, useEffect } from 'react';
import {
  Bike,
  CheckCircle,
  Phone,
  Mail,
  ShieldCheck,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import deliveryService from '../../services/deliveryService';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const DeliveryPartnerApprovalsPage = () => {
  const [pendingPartners, setPendingPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approveObj, setApproveObj] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchPendingPartners = async () => {
    try {
      setLoading(true);
      const res = await deliveryService.getAll({ isApproved: false });
      const data = res?.data || res;
      const list = data?.partners || (Array.isArray(data) ? data : []);
      setPendingPartners(list.filter((p) => !p.isApproved));
    } catch (err) {
      setToast({ message: 'Failed to retrieve pending delivery partners', type: 'error' });
      setPendingPartners([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingPartners();
  }, []);

  const handleApprove = async () => {
    if (!approveObj) return;
    try {
      setActionLoading(true);
      await deliveryService.approve(approveObj._id);
      setToast({
        message: `Delivery partner "${approveObj.user?.name || 'Rider'}" approved successfully!`,
        type: 'success',
      });
      setApproveObj(null);
      fetchPendingPartners();
    } catch (err) {
      setToast({ message: err?.message || 'Approval action failed', type: 'error' });
    } finally {
      setActionLoading(false);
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
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Approve Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!approveObj}
        title="Approve Rider Account?"
        message={`Authorize ${approveObj?.user?.name || 'this rider'} to accept customer delivery orders in Ahmedabad?`}
        confirmText="Yes, Approve Rider"
        cancelText="Cancel"
        onConfirm={handleApprove}
        onCancel={() => setApproveObj(null)}
      />

      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Rider Approvals</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Review pending vehicle documents and onboard new delivery fleet partners
          </p>
        </div>

        {pendingPartners.length > 0 ? (
          <div className="space-y-4">
            {pendingPartners.map((partner) => (
              <div
                key={partner._id}
                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:shadow-md transition"
              >
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 text-[#4B1416] flex items-center justify-center font-bold text-2xl flex-shrink-0">
                    <Bike className="w-7 h-7 text-[#B4691F]" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base sm:text-lg text-[#4B1416]">
                        {partner.user?.name || 'Delivery Partner'}
                      </h3>
                      <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full uppercase">
                        Pending Verification
                      </span>
                    </div>

                    <p className="text-xs text-gray-600">
                      Vehicle: <strong className="capitalize">{partner.vehicleType || 'Motorcycle'}</strong> •{' '}
                      Plate No: <span className="font-mono font-bold text-gray-800">{partner.vehicleNumber || 'Pending'}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 pt-1">
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {partner.user?.phone || 'No phone'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {partner.user?.email}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Applied: {new Date(partner.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <button
                    onClick={() => setApproveObj(partner)}
                    className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow flex items-center justify-center gap-1.5 transition"
                  >
                    <CheckCircle className="w-4 h-4" /> Approve Partner
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ShieldCheck}
            title="No Pending Rider Approvals"
            description="All delivery fleet applicants have been verified and processed."
          />
        )}
      </div>
    </div>
  );
};

export default DeliveryPartnerApprovalsPage;
