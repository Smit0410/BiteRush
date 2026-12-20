import { useState, useEffect } from 'react';
import userService from '../../services/userService';
import RestaurantCard from '../../components/restaurant/RestaurantCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import { Heart } from 'lucide-react';

const Favourites = () => {
  const [favourites, setFavourites] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFavourites = async () => {
    try {
      const res = await userService.getFavourites();
      const list = res?.data || res || [];
      setFavourites(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavourites();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">Favourite Spots</h1>
        <p className="text-sm text-gray-500 mt-0.5">Quick access to restaurants you love</p>
      </div>

      {loading ? (
        <Spinner />
      ) : favourites.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No favourite restaurants yet"
          message="Tap the heart icon on any restaurant card to save your top dining choices here!"
          actionLabel="Browse Restaurants"
          action={() => (window.location.href = '/restaurants')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {favourites.map((rest) => (
            <RestaurantCard
              key={rest._id || rest.id}
              restaurant={rest}
              isFav={true}
              onFavToggle={() => fetchFavourites()}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Favourites;
