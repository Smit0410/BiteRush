import { useState, useEffect } from 'react';
import { Heart, Plus, PackageCheck } from 'lucide-react';
import donationService from '../../services/donationService';
import DonationCard from '../../components/donation/DonationCard';
import DonationForm from '../../components/donation/DonationForm';
import ClaimModal from '../../components/donation/ClaimModal';
import Spinner from '../../components/common/Spinner';
import { useAuth } from '../../hooks/useAuth';

const FoodForEveryone = () => {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDonateForm, setShowDonateForm] = useState(false);
  const [claimDonation, setClaimDonation] = useState(null);

  const fetchData = async () => {
    try {
      const [resD, resS] = await Promise.all([
        donationService.getAll({ status: 'available' }),
        donationService.getStats(),
      ]);
      const dList = resD?.data?.donations || resD?.data || [];
      setDonations(Array.isArray(dList) ? dList : []);
      setStats(resS?.data || resS);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Hero Banner */}
      <div className="card p-8 bg-gradient-to-r from-orange-500 via-secondary to-amber-500 text-white rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase tracking-wider backdrop-blur-md">
            <Heart className="w-3.5 h-3.5 fill-white" />
            <span>Food for Everyone Initiative</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black">No Plate Left Empty</h1>
          <p className="text-white/90 text-sm leading-relaxed">
            Connecting restaurants, caterers, and generous citizens of Ahmedabad to donate fresh surplus meals directly to individuals and non-profits in need.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDonateForm((prev) => !prev)}
          className="bg-white text-secondary hover:bg-orange-50 font-bold px-6 py-3.5 rounded-xl shadow-lg transition-all active:scale-95 flex items-center gap-2 shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>{showDonateForm ? 'View Available Meals' : 'Donate Surplus Food'}</span>
        </button>
      </div>

      {/* Stats counter */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-5 border border-gray-100 bg-white text-center">
            <p className="text-xs text-gray-500 font-semibold uppercase">Total Meals Donated</p>
            <p className="text-2xl font-black text-primary mt-1">{stats.total || 0}</p>
          </div>
          <div className="card p-5 border border-gray-100 bg-white text-center">
            <p className="text-xs text-gray-500 font-semibold uppercase">Available Right Now</p>
            <p className="text-2xl font-black text-secondary mt-1">{stats.available || 0}</p>
          </div>
          <div className="card p-5 border border-gray-100 bg-white text-center">
            <p className="text-xs text-gray-500 font-semibold uppercase">Claimed & In Transit</p>
            <p className="text-2xl font-black text-amber-600 mt-1">{stats.claimed || 0}</p>
          </div>
          <div className="card p-5 border border-gray-100 bg-white text-center">
            <p className="text-xs text-gray-500 font-semibold uppercase">Delivered & Completed</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{stats.completed || 0}</p>
          </div>
        </div>
      )}

      {/* Toggle Form or Listing */}
      {showDonateForm ? (
        <div className="max-w-2xl mx-auto">
          <DonationForm
            onSuccess={() => {
              setShowDonateForm(false);
              fetchData();
            }}
          />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="border-b border-gray-200 pb-4 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-black text-primary">Available Surplus Food</h2>
              <p className="text-sm text-gray-500 mt-0.5">Ready for pickup by verified volunteers and community members.</p>
            </div>
          </div>

          {loading ? (
            <Spinner />
          ) : donations.length === 0 ? (
            <div className="text-center py-16 text-gray-500 card p-8 border border-gray-100 bg-white">
              No food donations currently available. Feel free to list a surplus meal!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {donations.map((d) => (
                <DonationCard key={d._id || d.id} donation={d} onClaimClick={(item) => setClaimDonation(item)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Claim Modal */}
      {claimDonation && (
        <ClaimModal
          isOpen={Boolean(claimDonation)}
          onClose={() => setClaimDonation(null)}
          donation={claimDonation}
          onClaimSuccess={() => {
            setClaimDonation(null);
            fetchData();
          }}
        />
      )}
    </div>
  );
};

export default FoodForEveryone;
