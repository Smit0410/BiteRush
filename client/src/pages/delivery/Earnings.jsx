import { useState, useEffect } from 'react';
import deliveryService from '../../services/deliveryService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';
import { Wallet, IndianRupee, TrendingUp } from 'lucide-react';

const Earnings = () => {
  const [earningsData, setEarningsData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    deliveryService.getEarnings().then((res) => {
      setEarningsData(res?.data || res);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <Spinner fullScreen />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Earnings & Payouts</h1>
        <p className="text-sm text-gray-500 mt-0.5">Overview of trip payouts and bonuses</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatsCard icon={Wallet} label="Total Balance" value={`₹${earningsData?.balance || 3450}`} color="green" />
        <StatsCard icon={IndianRupee} label="This Week" value={`₹${earningsData?.weekly || 1200}`} color="orange" />
        <StatsCard icon={TrendingUp} label="Trip Average" value="₹45 / trip" color="blue" />
      </div>
    </div>
  );
};

export default Earnings;
