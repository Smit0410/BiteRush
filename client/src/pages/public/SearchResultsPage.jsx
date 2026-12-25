import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, Utensils, Store } from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import dishService from '../../services/dishService';
import SearchBar from '../../components/common/SearchBar';
import RestaurantCard from '../../components/restaurant/RestaurantCard';
import DishCard from '../../components/dish/DishCard';
import Spinner from '../../components/common/Spinner';
import EmptyState from '../../components/common/EmptyState';
import Toast from '../../components/common/Toast';

const SearchResultsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';

  const [activeTab, setActiveTab] = useState('restaurants'); // 'restaurants' | 'dishes'
  const [restaurants, setRestaurants] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchResults = async () => {
      if (!query.trim()) {
        setRestaurants([]);
        setDishes([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const [resResponse, dishResponse] = await Promise.allSettled([
          restaurantService.getAll({ search: query.trim() }),
          dishService.getAll({ search: query.trim() }),
        ]);

        if (resResponse.status === 'fulfilled') {
          const rData = resResponse.value?.data || resResponse.value;
          setRestaurants(rData?.restaurants || (Array.isArray(rData) ? rData : []));
        } else {
          setRestaurants([]);
        }

        if (dishResponse.status === 'fulfilled') {
          const dData = dishResponse.value?.data || dishResponse.value;
          setDishes(dData?.dishes || (Array.isArray(dData) ? dData : []));
        } else {
          setDishes([]);
        }
      } catch (err) {
        setToast({ message: 'Error retrieving search results', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [query]);

  const handleSearch = (newQuery) => {
    if (newQuery.trim()) {
      setSearchParams({ q: newQuery.trim() });
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Search Header */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 max-w-3xl mx-auto">
          <div className="text-center mb-4">
            <h1 className="text-2xl font-extrabold text-[#4B1416]">
              {query ? `Search results for "${query}"` : 'Search Ahmedabad Food'}
            </h1>
            <p className="text-xs text-gray-500 mt-1">Discover restaurants and dishes matching your craving</p>
          </div>
          <SearchBar
            defaultValue={query}
            onSearch={handleSearch}
            placeholder="Search pizza, biryani, or restaurant name..."
          />
        </div>

        {/* Tab Controls */}
        <div className="flex justify-center">
          <div className="inline-flex max-w-full flex-wrap justify-center bg-white p-1 rounded-2xl border border-slate-200 shadow-sm">
            <button
              onClick={() => setActiveTab('restaurants')}
              className={`flex items-center gap-2 px-3 sm:px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all ${
                activeTab === 'restaurants'
                  ? 'bg-[#4B1416] text-white shadow'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>Restaurants</span>
              <span
                className={`ml-1 text-xs px-2 py-0.5 rounded-full ${
                  activeTab === 'restaurants' ? 'bg-white/20 text-white' : 'bg-slate-100 text-gray-600'
                }`}
              >
                {restaurants.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('dishes')}
              className={`flex items-center gap-2 px-3 sm:px-6 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all ${
                activeTab === 'dishes'
                  ? 'bg-[#4B1416] text-white shadow'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Utensils className="w-4 h-4" />
              <span>Dishes</span>
              <span
                className={`ml-1 text-xs px-2 py-0.5 rounded-full ${
                  activeTab === 'dishes' ? 'bg-white/20 text-white' : 'bg-slate-100 text-gray-600'
                }`}
              >
                {dishes.length}
              </span>
            </button>
          </div>
        </div>

        {/* Results Area */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <Spinner size="lg" />
          </div>
        ) : !query.trim() ? (
          <EmptyState
            title="Start Searching"
            description="Type a food item, cuisine or restaurant name above to see tasty results."
          />
        ) : activeTab === 'restaurants' ? (
          restaurants.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {restaurants.map((restaurant) => (
                <RestaurantCard key={restaurant._id} restaurant={restaurant} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={`No restaurants matching "${query}"`}
              description="Check out our dishes tab or try searching for another cuisine or dish."
              actionText="View Dishes Instead"
              onAction={() => setActiveTab('dishes')}
            />
          )
        ) : (
          dishes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {dishes.map((dish) => (
                <DishCard key={dish._id} dish={dish} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={`No dishes matching "${query}"`}
              description="Try looking under restaurants or searching with a different keyword."
              actionText="View Restaurants Instead"
              onAction={() => setActiveTab('restaurants')}
            />
          )
        )}
      </div>
    </div>
  );
};

export default SearchResultsPage;
