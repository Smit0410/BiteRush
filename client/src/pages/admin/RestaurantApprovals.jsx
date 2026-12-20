import { useState, useEffect } from 'react';
import restaurantService from '../../services/restaurantService';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import { useToast } from '../../components/common/Toast';

const RestaurantApprovals = () => {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const loadPending = async () => {
    try {
      const res = await restaurantService.getAll({ isApproved: false });
      const list = res?.data?.restaurants || res?.data || [];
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
      await restaurantService.approve(id);
      addToast('Restaurant approved successfully!', 'success');
      loadPending();
    } catch (err) {
      addToast(err?.message || 'Approval failed', 'error');
    }
  };

  const handleReject = async (id) => {
    try {
      await restaurantService.reject(id);
      addToast('Restaurant application rejected', 'info');
      loadPending();
    } catch (err) {
      addToast(err?.message || 'Reject failed', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Restaurant Approvals</h1>
        <p className="text-sm text-gray-500 mt-0.5">Review and verify new restaurant onboarding requests</p>
      </div>

      {loading ? (
        <Spinner />
      ) : pending.length === 0 ? (
        <div className="card p-12 text-center text-gray-500 bg-white">
          No pending restaurant applications right now. All caught up!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pending.map((r) => (
            <div key={r._id || r.id} className="card p-6 border border-gray-100 bg-white space-y-4">
              <div>
                <h3 className="font-bold text-lg text-primary">{r.name}</h3>
                <p className="text-xs text-gray-500 mt-1">Owner: {r.owner?.name} ({r.owner?.email})</p>
                <p className="text-xs text-gray-500">Cuisine: {Array.isArray(r.cuisineType) ? r.cuisineType.join(', ') : r.cuisineType}</p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button variant="danger" size="sm" onClick={() => handleReject(r._id || r.id)}>
                  Reject
                </Button>
                <Button variant="success" size="sm" onClick={() => handleApprove(r._id || r.id)}>
                  Approve Store
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RestaurantApprovals;
