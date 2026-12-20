import StatsCard from '../../components/dashboard/StatsCard';
import { BarChart3, TrendingUp, IndianRupee, Users } from 'lucide-react';

const Reports = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Financial & Platform Reports</h1>
        <p className="text-sm text-gray-500 mt-0.5">Platform revenue, commission fees, and operational summaries</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard icon={IndianRupee} label="Total GMV" value="₹1,84,500" trend="+18%" color="green" />
        <StatsCard icon={TrendingUp} label="Platform Commission" value="₹36,900" trend="+20%" color="orange" />
        <StatsCard icon={BarChart3} label="Completed Deliveries" value="642" color="blue" />
        <StatsCard icon={Users} label="Active Vendors" value="38" color="purple" />
      </div>

      <div className="card p-8 border border-gray-100 bg-white text-center text-sm text-gray-500">
        Monthly report export is generated on the 1st of every calendar month.
      </div>
    </div>
  );
};

export default Reports;
