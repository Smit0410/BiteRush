import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Package,
  Calendar,
  TrendingUp,
  Info,
  CheckCircle,
} from 'lucide-react';
import deliveryService from '../../services/deliveryService';
import StatsCard from '../../components/dashboard/StatsCard';
import Spinner from '../../components/common/Spinner';
import Toast from '../../components/common/Toast';

const EarningsPage = () => {
  const [earnings, setEarnings] = useState(null);
  const [recentDeliveries, setRecentDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchEarningsData = async () => {
      try {
        setLoading(true);
        const [earnRes, histRes] = await Promise.allSettled([
          deliveryService.getEarnings(),
          deliveryService.getHistory({ limit: 10 }),
        ]);

        if (earnRes.status === 'fulfilled') {
          const e = earnRes.value?.data || earnRes.value;
          setEarnings(e);
        }

        if (histRes.status === 'fulfilled') {
          const h = histRes.value?.data || histRes.value;
          setRecentDeliveries(h?.orders || (Array.isArray(h) ? h : []));
        }
      } catch (err) {
        setToast({ message: 'Failed to retrieve earnings summary', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchEarningsData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const totalEarnings = earnings?.totalEarnings || 0;
  const totalDeliveries = earnings?.totalDeliveries || 0;
  const todayEarnings = earnings?.todayEarnings || 0;
  const thisMonthEarnings = totalEarnings; // Simulated current month

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">Fleet Earnings & Payouts</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Track your delivery pay with standard fixed ₹40 per trip rates
          </p>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard
            title="Total Earnings"
            value={`₹${totalEarnings.toLocaleString('en-IN')}`}
            icon={DollarSign}
            color="green"
            description="Lifetime earnings"
          />
          <StatsCard
            title="Total Deliveries"
            value={totalDeliveries}
            icon={Package}
            color="blue"
            description="All trips fulfilled"
          />
          <StatsCard
            title="Today's Earnings"
            value={`₹${todayEarnings}`}
            icon={Calendar}
            color="orange"
            description={`${earnings?.todayDeliveries || 0} deliveries today`}
          />
          <StatsCard
            title="This Month"
            value={`₹${thisMonthEarnings.toLocaleString('en-IN')}`}
            icon={TrendingUp}
            color="purple"
            description="Monthly accrued payout"
          />
        </div>

        {/* Fixed Payout Breakdown Banner */}
        <div className="bg-gradient-to-r from-[#4B1416] to-amber-900 rounded-3xl p-6 sm:p-8 text-white shadow-md flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#B4691F] text-white flex items-center justify-center font-bold text-xl shadow">
              ₹40
            </div>
            <div>
              <h2 className="text-lg font-bold">Standard Fixed Payout Model</h2>
              <p className="text-xs text-amber-100 max-w-md mt-0.5">
                Every successfully delivered order grants you ₹40 automatically added to your fleet balance. Direct weekly bank transfers processed every Monday.
              </p>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/20 text-xs font-semibold text-amber-200">
            Payment Cycle: Weekly on Mondays
          </div>
        </div>

        {/* Recent Deliveries Table with Earnings */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-100 space-y-4">
          <h2 className="text-lg font-bold text-[#4B1416]">Recent Delivery Payouts</h2>

          {recentDeliveries.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-3">Order Number</th>
                    <th className="py-3 px-3">Restaurant</th>
                    <th className="py-3 px-3">Customer Area</th>
                    <th className="py-3 px-3">Trip Fee</th>
                    <th className="py-3 px-3">Payout Status</th>
                    <th className="py-3 px-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentDeliveries.map((d) => (
                    <tr key={d._id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-3 font-mono font-bold text-[#4B1416]">
                        #{d.orderNumber || d._id?.slice(-6)}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-gray-800">
                        {d.restaurant?.name || 'Restaurant'}
                      </td>
                      <td className="py-3.5 px-3 text-gray-600">
                        {d.deliveryAddress?.area || 'Ahmedabad'}
                      </td>
                      <td className="py-3.5 px-3 font-extrabold text-green-600 text-sm">
                        +₹40
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-bold text-[10px]">
                          Credited
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-gray-400">
                        {new Date(d.actualDeliveryTime || d.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">
              No recent earnings transactions found.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default EarningsPage;
