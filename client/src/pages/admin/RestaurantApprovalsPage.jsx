import React, { useState, useEffect } from 'react';
import {
  Store,
  CheckCircle,
  XCircle,
  Calendar,
  MapPin,
  Clock,
  ShieldCheck,
  User,
} from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';
import getImageUrl from '../../utils/imageUrl';

const RestaurantApprovalsPage = () => {
  const [pendingRestaurants, setPendingRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionModal, setActionModal] = useState({ isOpen: false, id: null, type: null, name: '' });
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const fetchPending = async () => {
    try {
      setLoading(true);
      const res = await restaurantService.getAll({ isApproved: false });
      const data = res?.data || res;
      const list = data?.restaurants || (Array.isArray(data) ? data : []);
      setPendingRestaurants(list.filter((r) => !r.isApproved));
    } catch (err) {
      setToast({ message: 'Failed to retrieve pending restaurant registrations', type: 'error' });
      setPendingRestaurants([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleConfirmAction = async () => {
    const { id, type, name } = actionModal;
    if (!id || !type) return;

    try {
      setActionLoading(true);
      if (type === 'approve') {
        await restaurantService.approve(id);
        setToast({ message: `Restaurant "${name}" has been approved!`, type: 'success' });
      } else {
        await restaurantService.reject(id);
        setToast({ message: `Restaurant "${name}" registration was rejected`, type: 'info' });
      }
      setActionModal({ isOpen: false, id: null, type: null, name: '' });
      fetchPending();
    } catch (err) {
      setToast({ message: err?.message || 'Failed to complete review action', type: 'error' });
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

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={actionModal.isOpen}
        title={actionModal.type === 'approve' ? 'Approve Restaurant Registration?' : 'Reject Restaurant Registration?'}
        message={
          actionModal.type === 'approve'
            ? `Are you sure you want to approve "${actionModal.name}"? They will go live and start taking orders on BiteRush.`
            : `Are you sure you want to reject "${actionModal.name}"? The owner will be notified to correct their application.`
        }
        confirmText={actionModal.type === 'approve' ? 'Yes, Approve' : 'Yes, Reject'}
        cancelText="Cancel"
        onConfirm={handleConfirmAction}
        onCancel={() => setActionModal({ isOpen: false, id: null, type: null, name: '' })}
      />

      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Restaurant Approvals</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Review and verify new kitchen partner applications across Ahmedabad
          </p>
        </div>

        {pendingRestaurants.length > 0 ? (
          <div className="space-y-4">
            {pendingRestaurants.map((res) => (
              <div
                key={res._id}
                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-md transition"
              >
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-orange-100 text-[#B4691F] flex items-center justify-center font-bold text-2xl flex-shrink-0">
                    {getImageUrl(res.logo) ? (
                      <img src={getImageUrl(res.logo)} alt="" className="w-full h-full object-cover rounded-2xl" />
                    ) : (
                      <Store className="w-8 h-8" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-[#4B1416]">{res.name}</h3>
                      <span className="text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full uppercase">
                        Awaiting Verification
                      </span>
                    </div>

                    <p className="text-xs text-gray-600 flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-gray-400" />
                      Owner: <strong>{res.owner?.name || 'Applicant'}</strong> ({res.owner?.email || res.email || 'N/A'})
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 pt-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-gray-400" />
                        {res.address?.area || 'Ahmedabad'}
                      </span>
                      <span>•</span>
                      <span>
                        Cuisine: {Array.isArray(res.cuisineType) ? res.cuisineType.join(', ') : res.cuisineType || 'General'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-gray-400">
                        <Calendar className="w-3 h-3" />
                        Registered: {new Date(res.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end md:self-auto">
                  <button
                    onClick={() =>
                      setActionModal({
                        isOpen: true,
                        id: res._id,
                        type: 'approve',
                        name: res.name,
                      })
                    }
                    className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow flex items-center gap-1.5 transition"
                  >
                    <CheckCircle className="w-4 h-4" /> Approve
                  </button>

                  <button
                    onClick={() =>
                      setActionModal({
                        isOpen: true,
                        id: res._id,
                        type: 'reject',
                        name: res.name,
                      })
                    }
                    className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5 transition"
                  >
                    <XCircle className="w-4 h-4" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ShieldCheck}
            title="All Caught Up!"
            description="There are currently no restaurant applications awaiting approval."
          />
        )}
      </div>
    </div>
  );
};

export default RestaurantApprovalsPage;
