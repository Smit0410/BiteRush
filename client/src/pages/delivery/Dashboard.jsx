import { useState, useEffect } from 'react';
import { Truck, Wallet, CheckCircle, Clock } from 'lucide-react';
import deliveryService from '../../services/deliveryService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';

const DeliveryDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [assigned, setAssigned] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [resP, resA] = await Promise.all([
          deliveryService.getProfile(),
          deliveryService.getAssigned(),
        ]);
        setProfile(resP?.data || resP);
        const list = resA?.data || resA || [];
        setAssigned(Array.isArray(list) ? list : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Rider Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">Welcome back, deliver smiles safely across Ahmedabad!</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard icon={Truck} label="Active Orders" value={assigned.length} color="orange" />
        <StatsCard icon={CheckCircle} label="Completed Deliveries" value={profile?.totalDeliveries || 0} color="green" />
        <StatsCard icon={Wallet} label="Total Earnings" value={`₹${profile?.earnings || 0}`} color="blue" />
        <StatsCard icon={Clock} label="Status" value={profile?.isOnline ? 'Online' : 'Offline'} color="purple" />
      </div>

      <div className="card p-6 border border-gray-100 bg-white">
        <h2 className="text-xl font-bold text-primary mb-4">Current Trips ({assigned.length})</h2>
        {assigned.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">No assigned orders right now. Ensure you're online to receive orders!</p>
        ) : (
          <div className="space-y-4">
            {assigned.map((order) => (
              <div key={order._id || order.id} className="p-4 border border-gray-100 rounded-xl flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900">Order #{order._id?.slice(-6).toUpperCase()}</h4>
                  <p className="text-xs text-gray-500">{order.restaurant?.name} ➜ {order.deliveryAddress?.area}</p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-secondary/10 text-secondary uppercase">
                  {order.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DeliveryDashboard;
