import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Clock, Bike, IndianRupee } from 'lucide-react';
import StarRating from '../common/StarRating';
import { useAuth } from '../../hooks/useAuth';
import userService from '../../services/userService';
import getImageUrl, { DEFAULT_RESTAURANT_COVER } from '../../utils/imageUrl';

const RestaurantCard = ({ restaurant, isFav = false, onFavToggle }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [favourited, setFavourited] = useState(isFav);
  const [favLoading, setFavLoading] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const id = restaurant?._id || restaurant?.id;
  const cuisines = Array.isArray(restaurant?.cuisineType)
    ? restaurant.cuisineType
    : typeof restaurant?.cuisineType === 'string'
    ? restaurant.cuisineType.split(',').map((s) => s.trim())
    : ['Multi-Cuisine'];

  const handleCardClick = () => {
    if (id) {
      navigate(`/restaurants/${id}`);
    }
  };

  const handleFavClick = async (e) => {
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    if (favLoading) return;

    setFavLoading(true);
    try {
      if (favourited) {
        await userService.removeFavourite(id);
        setFavourited(false);
        onFavToggle?.(id, false);
      } else {
        await userService.addFavourite(id);
        setFavourited(true);
        onFavToggle?.(id, true);
      }
    } catch (err) {
      console.error('Failed to toggle favourite:', err);
    } finally {
      setFavLoading(false);
    }
  };

  const isOpen = restaurant?.isActive ?? true;
  const fallbackCoverUrl = getImageUrl(DEFAULT_RESTAURANT_COVER);
  const coverUrl = getImageUrl(restaurant?.coverImage) || fallbackCoverUrl;
  const logoUrl = getImageUrl(restaurant?.logo);

  return (
    <div
      onClick={handleCardClick}
      className="card group cursor-pointer overflow-hidden border-[#E4CFA6] flex flex-col transform hover:-translate-y-1 transition-all duration-300"
    >
      {/* Cover Image & Badges */}
      <div className="relative h-48 w-full bg-gradient-to-tr from-[#5A1A19] to-[#8E4E14] overflow-hidden">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={restaurant.name}
            onError={(e) => {
              if (e.currentTarget.src !== fallbackCoverUrl) e.currentTarget.src = fallbackCoverUrl;
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#F3E1C8]/50 font-display text-2xl tracking-wider uppercase">
            {restaurant?.name || 'BiteRush'}
          </div>
        )}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#2B1A14]/75 via-transparent to-[#2B1A14]/20" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gold/50" />

        {/* Open / Closed badge */}
        <div className="absolute top-3 left-3">
          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] backdrop-blur-md shadow-sm border ${
              isOpen
                ? 'bg-[#1F5137]/95 text-[#F1E6CE] border-gold/40'
                : 'bg-[#7A1414]/95 text-[#F1E6CE] border-[#C9A227]/30'
            }`}
          >
            {isOpen ? 'Open Now' : 'Closed'}
          </span>
        </div>

        {/* Heart Favourite Button */}
        <button
          type="button"
          onClick={handleFavClick}
          disabled={favLoading}
          className="absolute top-3 right-3 p-2 rounded-full bg-[#FFFBF3]/90 hover:bg-[#FFFBF3] text-primary border border-gold/40 shadow-md transition-all duration-200 active:scale-90"
          aria-label="Add to favourites"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              favourited ? 'fill-[#B4691F] text-[#B4691F]' : 'text-[#7E4A1B]'
            }`}
          />
        </button>

        {/* Logo circle overlay */}
        <div className="absolute -bottom-5 left-4 w-12 h-12 rounded-lg bg-cream-card border border-gold/50 shadow-md overflow-hidden flex items-center justify-center">
          {logoUrl && !logoFailed ? (
            <img
              src={logoUrl}
              alt=""
              onError={() => setLogoFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="font-display text-[#8E4E14] text-base">
              {restaurant?.name?.charAt(0) || 'R'}
            </span>
          )}
        </div>
      </div>

      {/* Restaurant Info */}
      <div className="p-5 pt-7 flex-1 flex flex-col justify-between bg-cream-card">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-lg text-primary group-hover:text-secondary transition-colors line-clamp-1">
              {restaurant?.name}
            </h3>
            <div className="flex items-center gap-1 bg-cream-deep px-2 py-0.5 rounded border border-[#DCC49B] shrink-0">
              <StarRating rating={Number(restaurant?.avgRating) || 0} max={1} size={14} />
              <span className="text-xs font-bold text-[#7E4A1B]">
                {(Number(restaurant?.avgRating) || 0).toFixed(1)}
              </span>
              <span className="text-[11px] text-ink-soft/70">({restaurant?.totalReviews ?? restaurant?.totalRatings ?? 0})</span>
            </div>
          </div>

          {/* Cuisine chips */}
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {cuisines.slice(0, 3).map((cuisine, idx) => (
              <span
                key={idx}
                className="text-[11px] font-medium px-2 py-0.5 rounded bg-cream-deep text-ink-soft border border-[#E9D9B8]"
              >
                {cuisine}
              </span>
            ))}
          </div>
        </div>

        {/* Metadata row: Delivery time, Min order, Delivery fee */}
        <div className="mt-4 pt-3 border-t border-[#E9D9B8] flex items-center justify-between text-xs text-ink-soft font-medium">
          <div className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-secondary" />
            <span>{restaurant?.deliveryTime || restaurant?.estimatedDeliveryTime || '30-40 mins'}</span>
          </div>
          <span className="text-gold">❖</span>
          <div className="flex items-center gap-0.5">
            <IndianRupee className="w-3 h-3 text-secondary" />
            <span>Min ₹{restaurant?.minOrder ?? 0}</span>
          </div>
          <span className="text-gold">❖</span>
          <div className="flex items-center gap-1">
            <Bike className="w-3.5 h-3.5 text-secondary" />
            <span>{restaurant?.deliveryFee ? `₹${restaurant.deliveryFee}` : 'Free'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RestaurantCard;
