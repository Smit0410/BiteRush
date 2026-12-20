import { Clock, MapPin, Package, User } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import getImageUrl from '../../utils/imageUrl';

const DonationCard = ({ donation, onClaimClick }) => {
  const { user } = useAuth();

  const id = donation?._id;
  const foodName = donation?.foodName || 'Surplus Meals';
  const donorName = donation?.donor?.name || 'Kind Donor';
  const donorId = donation?.donor?._id || donation?.donor;
  const isOwner = user && user._id && donorId && user._id.toString() === donorId.toString();

  const isVeg = donation?.foodType === 'veg';
  const quantity = `${donation?.quantity || 1} ${donation?.unit || 'servings'}`;
  const status = donation?.status || 'available';
  const pickupArea = donation?.pickupAddress?.area || donation?.pickupAddress?.city || 'Ahmedabad';

  const formatTime = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const canClaim = status === 'available' && user && !isOwner;
  const imageUrl = getImageUrl(donation?.image);

  return (
    <div className="card overflow-hidden border border-gray-100 flex flex-col justify-between hover:shadow-lg transition-all">
      {/* Food Image with status overlay */}
      <div className="relative h-44 w-full bg-gradient-to-tr from-secondary/80 to-amber-600 overflow-hidden">
        {imageUrl ? (
          <img src={imageUrl} alt={foodName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/90 p-4 text-center">
            <Package className="w-10 h-10 mb-2 opacity-80" />
            <span className="font-bold text-sm tracking-wide">{foodName}</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex gap-2">
          <StatusBadge status={status} type="donation" />
        </div>

        {/* Food type pill */}
        <div className="absolute top-3 right-3">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold shadow-sm backdrop-blur-md ${
              isVeg
                ? 'bg-green-100/90 text-green-800 border border-green-300'
                : 'bg-red-100/90 text-red-800 border border-red-300'
            }`}
          >
            {isVeg ? 'Veg' : 'Non-Veg'}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-bold text-lg text-primary line-clamp-1">{foodName}</h3>
            <span className="px-2.5 py-1 rounded-lg bg-orange-50 text-secondary text-xs font-bold shrink-0 border border-secondary/20">
              {quantity}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-2">
            <User className="w-3.5 h-3.5 text-gray-400" />
            <span>Donated by <strong className="text-gray-700">{donorName}</strong></span>
          </div>

          <p className="text-xs text-gray-500 mt-2.5 line-clamp-2 leading-relaxed">
            {donation?.description || 'Fresh and hygienic meals available for pickup.'}
          </p>

          <div className="mt-4 pt-3 border-t border-gray-100 space-y-2 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-secondary shrink-0" />
              <span className="truncate">{pickupArea}</span>
            </div>

            {donation?.availableFrom && (
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-secondary shrink-0" />
                <span>
                  {formatDate(donation.availableFrom)}, {formatTime(donation.availableFrom)}
                  {donation.availableTill && ` - ${formatTime(donation.availableTill)}`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Claim button */}
        <div className="mt-5 pt-3 border-t border-gray-100">
          {canClaim ? (
            <button
              type="button"
              onClick={() => onClaimClick?.(donation)}
              className="w-full btn-primary !py-2.5 !text-sm text-center font-bold"
            >
              Claim Food
            </button>
          ) : isOwner ? (
            <div className="text-center py-2 text-xs font-semibold text-gray-500 bg-gray-50 rounded-xl">
              You posted this donation
            </div>
          ) : status !== 'available' ? (
            <div className="text-center py-2 text-xs font-semibold text-gray-500 bg-gray-50 rounded-xl capitalize">
              {status}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onClaimClick?.(donation)}
              className="w-full btn-outline !py-2.5 !text-sm text-center font-bold"
            >
              Sign In to Claim
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DonationCard;
