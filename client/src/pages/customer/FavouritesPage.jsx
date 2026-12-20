import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Trash2, ArrowRight } from 'lucide-react';
import userService from '../../services/userService';
import RestaurantCard from '../../components/restaurant/RestaurantCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Toast from '../../components/common/Toast';

const FavouritesPage = () => {
  const navigate = useNavigate();
  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const fetchFavourites = async () => {
    try {
      setLoading(true);
      const res = await userService.getFavourites();
      const data = res?.data || res;
      setFavourites(Array.isArray(data) ? data : []);
    } catch (err) {
      setToast({ message: 'Failed to load favourite restaurants', type: 'error' });
      setFavourites([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavourites();
  }, []);

  const handleRemoveFavourite = async (restaurantId, e) => {
    if (e) e.stopPropagation();
    try {
      await userService.removeFavourite(restaurantId);
      setFavourites((prev) => prev.filter((r) => r._id !== restaurantId));
      setToast({ message: 'Removed from favourites', type: 'success' });
    } catch (err) {
      setToast({ message: 'Could not remove restaurant', type: 'error' });
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#4B1416]">My Favourites</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Your handpicked dining spots across Ahmedabad for quick ordering
          </p>
        </div>

        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : favourites.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {favourites.map((restaurant) => (
              <div key={restaurant._id} className="relative group">
                <RestaurantCard restaurant={restaurant} />
                <button
                  onClick={(e) => handleRemoveFavourite(restaurant._id, e)}
                  title="Remove from favourites"
                  className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-red-50 text-red-500 flex items-center justify-center shadow transition backdrop-blur-sm"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Heart}
            title="No favourites yet"
            description="Explore restaurants in Ahmedabad and tap the heart icon to bookmark your top favorites."
            actionText="Explore Restaurants"
            onAction={() => navigate('/restaurants')}
          />
        )}
      </div>
    </div>
  );
};

export default FavouritesPage;
