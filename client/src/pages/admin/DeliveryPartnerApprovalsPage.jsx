import React, { useState, useEffect, useCallback } from 'react';
import {
  Bike,
  CheckCircle,
  Phone,
  Mail,
  ShieldCheck,
  Calendar,
  Clock,
  XCircle,
  AlertTriangle,
  FileText,
  RefreshCw,
  Eye,
  User,
} from 'lucide-react';
import deliveryService from '../../services/deliveryService';
import Modal from '../../components/common/Modal';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';

const STATUS_META = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  under_review: { label: 'Under Review', className: 'bg-blue-50 text-blue-800 border-blue-200' },
  rejected: { label: 'Rejected', className: 'bg-red-50 text-red-700 border-red-200' },
  resubmission_required: {
    label: 'Resubmission Required',
    className: 'bg-orange-50 text-orange-800 border-orange-300',
  },
  approved: { label: 'Approved', className: 'bg-green-50 text-green-700 border-green-200' },
};

const DOCUMENT_TYPES = [
  { type: 'profilePhoto', label: 'Profile Photo' },
  { type: 'license', label: 'Driving Licence' },
  { type: 'idProof', label: 'ID Proof' },
];

const DeliveryPartnerApprovalsPage = () => {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [docLoading, setDocLoading] = useState('');
  const [toast, setToast] = useState(null);

  const fetchPendingPartners = useCallback(async () => {
    try {
      setLoading(true);
      const res = await deliveryService.getAll({ limit: 50 });
      const data = res?.data || res;
      const list = data?.partners || (Array.isArray(data) ? data : []);
      // Show riders who submitted for review first.
      const order = { under_review: 0, pending: 1, resubmission_required: 2, rejected: 3 };
      setPartners(
        list
          // API serializes legacy isApproved records to the same effective status
          // used by Fleet Management, so this queue and the fleet stay consistent.
          .filter((p) => !p.isApproved)
          .sort((a, b) => (order[a.verificationStatus ?? 'pending'] ?? 9) - (order[b.verificationStatus ?? 'pending'] ?? 9))
      );
    } catch (err) {
      setToast({ message: 'Failed to retrieve pending delivery partners', type: 'error' });
      setPartners([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPendingPartners();
  }, [fetchPendingPartners]);

  const openReview = async (partner) => {
    setSelected(partner);
    setReason('');
    try {
      setDetailLoading(true);
      const res = await deliveryService.getById(partner._id);
      setSelected(res?.data || res);
    } catch (err) {
      setToast({ message: err?.message || 'Failed to load rider details', type: 'error' });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDecision = async (status) => {
    if (!selected) return;
    if ((status === 'rejected' || status === 'resubmission_required') && reason.trim().length < 3) {
      setToast({ message: 'Please enter a short reason for the rider', type: 'error' });
      return;
    }

    try {
      setActionLoading(true);
      const res = await deliveryService.updateVerification(selected._id, {
        status,
        reason: reason.trim(),
      });
      const updated = res?.data || res;
      const name = updated?.user?.name || selected.user?.name || 'Rider';
      const label =
        status === 'approved'
          ? 'approved'
          : status === 'rejected'
          ? 'rejected'
          : 'sent back for resubmission';
      setToast({ message: `${name} was ${label}.`, type: 'success' });
      setSelected(null);
      setReason('');
      fetchPendingPartners();
    } catch (err) {
      setToast({ message: err?.message || 'Action failed', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const openDocument = async (docType) => {
    if (!selected) return;
    try {
      setDocLoading(docType);
      const blob = await deliveryService.getDocumentBlob(selected._id, docType);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setToast({ message: err?.message || 'Could not open document', type: 'error' });
    } finally {
      setDocLoading('');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const docMeta = (type) => {
    if (type === 'license') return selected?.documents?.licenseFile;
    if (type === 'idProof') return selected?.documents?.idProofFile;
    return selected?.profilePhoto;
  };

  const selectedStatus = selected?.verificationStatus || 'pending';

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Review Modal */}
      <Modal
        isOpen={!!selected}
        onClose={() => !actionLoading && setSelected(null)}
        title="Review Rider Verification"
        size="lg"
      >
        {selected && (
          <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
            {detailLoading ? (
              <div className="py-10 flex justify-center"><Spinner size="lg" /></div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-[#4B1416]">
                      {selected.user?.name || 'Delivery Partner'}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {selected.user?.email} • {selected.user?.phone || 'No phone'}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold border px-2 py-0.5 rounded-full uppercase ${STATUS_META[selectedStatus]?.className || ''}`}
                  >
                    {STATUS_META[selectedStatus]?.label || selectedStatus}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">Vehicle</p>
                    <p className="font-bold text-gray-800 capitalize mt-1">
                      {selected.vehicleType} • {selected.vehicleNumber || 'N/A'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">Driving Licence</p>
                    <p className="font-mono font-bold text-gray-800 mt-1">
                      {selected.licenceNumber || 'Not provided'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 sm:col-span-2">
                    <p className="text-[10px] font-bold text-gray-400 uppercase">Address</p>
                    <p className="text-gray-800 mt-1">
                      {[selected.address?.line1, selected.address?.area, selected.address?.city, selected.address?.state, selected.address?.pincode]
                        .filter(Boolean)
                        .join(', ') || 'Not provided'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Verification Documents
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {DOCUMENT_TYPES.map((doc) => {
                      const meta = docMeta(doc.type);
                      const uploaded = Boolean(meta?.uploaded);
                      return (
                        <div
                          key={doc.type}
                          className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-2"
                        >
                          <p className="text-xs font-bold text-[#4B1416] flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5" /> {doc.label}
                          </p>
                          {uploaded ? (
                            <>
                              <p className="text-[10px] text-gray-500 break-all">{meta.originalName}</p>
                              <button
                                type="button"
                                onClick={() => openDocument(doc.type)}
                                disabled={docLoading === doc.type}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B4691F] hover:underline disabled:opacity-50"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                {docLoading === doc.type ? 'Opening...' : 'Open document'}
                              </button>
                            </>
                          ) : (
                            <p className="text-[10px] text-gray-400">Not uploaded</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {selected.verificationHistory?.length > 0 && (
                  <div>
                    <p className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">History</p>
                    <ul className="space-y-1.5">
                      {[...selected.verificationHistory].reverse().map((entry, idx) => (
                        <li key={idx} className="text-[11px] text-gray-600 flex items-start gap-2">
                          <Clock className="w-3 h-3 mt-0.5 flex-shrink-0 text-gray-400" />
                          <span>
                            <strong className="capitalize">{String(entry.status).replace('_', ' ')}</strong>
                            {' • '}
                            {new Date(entry.at).toLocaleString()}
                            {entry.note ? ` • ${entry.note}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-700">
                    Reason (required for reject or resubmission)
                  </label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    maxLength={500}
                    placeholder="e.g. Licence photo is not readable. Please upload a clear photo."
                    className="w-full text-xs sm:text-sm p-3 rounded-xl border border-gray-200 outline-none focus:border-[#B4691F]"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2 justify-end pt-1">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleDecision('resubmission_required')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-300 bg-orange-50 px-4 py-2.5 text-xs font-bold text-orange-800 hover:bg-orange-100 disabled:opacity-50"
                  >
                    <AlertTriangle className="w-4 h-4" /> Request Resubmission
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleDecision('rejected')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleDecision('approved')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-green-600 hover:bg-green-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <CheckCircle className="w-4 h-4" /> Approve Rider
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>

      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">Rider Approvals</h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Review rider details and private documents, then approve, reject or request resubmission
            </p>
          </div>
          <button
            onClick={fetchPendingPartners}
            className="self-start sm:self-auto flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-200 px-3.5 py-2 rounded-xl hover:bg-slate-50 transition shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {partners.length > 0 ? (
          <div className="space-y-4">
            {partners.map((partner) => {
              const status = partner.verificationStatus || 'pending';
              const meta = STATUS_META[status] || STATUS_META.pending;
              return (
                <div
                  key={partner._id}
                  className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-6 hover:shadow-md transition"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 text-[#4B1416] flex items-center justify-center font-bold text-2xl flex-shrink-0">
                      <Bike className="w-7 h-7 text-[#B4691F]" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-base sm:text-lg text-[#4B1416]">
                          {partner.user?.name || 'Delivery Partner'}
                        </h3>
                        <span className={`text-[10px] font-bold border px-2 py-0.5 rounded-full uppercase ${meta.className}`}>
                          {meta.label}
                        </span>
                      </div>

                      <p className="text-xs text-gray-600">
                        Vehicle: <strong className="capitalize">{partner.vehicleType || 'Motorcycle'}</strong> •{' '}
                        Plate No: <span className="font-mono font-bold text-gray-800">{partner.vehicleNumber || 'Pending'}</span>
                        {partner.licenceNumber ? (
                          <> • Licence: <span className="font-mono font-bold text-gray-800">{partner.licenceNumber}</span></>
                        ) : null}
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
                          <Calendar className="w-3 h-3" />
                          {partner.submittedAt
                            ? `Submitted: ${new Date(partner.submittedAt).toLocaleDateString()}`
                            : `Applied: ${new Date(partner.createdAt).toLocaleDateString()}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <button
                      onClick={() => openReview(partner)}
                      className="w-full sm:w-auto bg-[#4B1416] hover:bg-[#6B1D1D] text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow flex items-center justify-center gap-1.5 transition"
                    >
                      <User className="w-4 h-4" /> Review
                    </button>
                  </div>
                </div>
              );
            })}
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
