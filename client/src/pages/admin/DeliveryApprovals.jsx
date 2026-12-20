import { useState, useEffect } from 'react';
import deliveryService from '../../services/deliveryService';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import { useToast } from '../../components/common/Toast';

const DeliveryApprovals = () => {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const loadPending = async () => {
    try {
      const res = await deliveryService.getAll({ isApproved: false });
      const list = res?.data?.partners || res?.data || [];
      setPending(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPending();
  }, []);

  const handleApprove = async (id) => {
    try {
      await deliveryService.approve(id);
      addToast('Delivery partner approved!', 'success');
      loadPending();
    } catch (err) {
      addToast(err?.message || 'Approval failed', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Rider Approvals</h1>
        <p className="text-sm text-gray-500 mt-0.5">Verify rider documents and onboard partners</p>
      </div>

      {loading ? (
        <Spinner />
      ) : pending.length === 0 ? (
        <div className="card p-12 text-center text-gray-500 bg-white">
          No pending rider registrations.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pending.map((r) => (
            <div key={r._id || r.id} className="card p-6 border border-gray-100 bg-white space-y-4">
              <div>
                <h3 className="font-bold text-lg text-primary">{r.user?.name}</h3>
                <p className="text-xs text-gray-500 mt-1">Email: {r.user?.email} | Phone: {r.user?.phone}</p>
                <p className="text-xs text-gray-500">Vehicle: {r.vehicle?.type} - {r.vehicle?.registrationNumber}</p>
              </div>

              <div className="flex justify-end pt-2">
                <Button size="sm" onClick={() => handleApprove(r._id || r.id)}>
                  Approve Rider
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DeliveryApprovals;
