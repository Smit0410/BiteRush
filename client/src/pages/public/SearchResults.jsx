import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import restaurantService from '../../services/restaurantService';
import dishService from '../../services/dishService';
import RestaurantCard from '../../components/restaurant/RestaurantCard';
import DishCard from '../../components/dish/DishCard';
import Spinner from '../../components/common/Spinner';

const SearchResults = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [restaurants, setRestaurants] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleSearch = async () => {
      setLoading(true);
      try {
        const [resR, resD] = await Promise.all([
          restaurantService.getAll({ search: query }),
          dishService.getAll({ search: query }),
        ]);
        const rList = resR?.data?.restaurants || resR?.data || [];
        const dList = resD?.data?.dishes || resD?.data || [];
        setRestaurants(Array.isArray(rList) ? rList : []);
        setDishes(Array.isArray(dList) ? dList : []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (query) handleSearch();
  }, [query]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-primary">
          Search Results for "<span className="text-secondary">{query}</span>"
        </h1>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-8">
          {restaurants.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-primary mb-4">Restaurants ({restaurants.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {restaurants.map((r) => (
                  <RestaurantCard key={r._id || r.id} restaurant={r} />
                ))}
              </div>
            </div>
          )}

          {dishes.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-primary mb-4">Dishes ({dishes.length})</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {dishes.map((d) => (
                  <DishCard key={d._id || d.id} dish={d} />
                ))}
              </div>
            </div>
          )}

          {restaurants.length === 0 && dishes.length === 0 && (
            <div className="text-center py-16 text-gray-500">
              No results found for "{query}". Try searching with different keywords.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchResults;
