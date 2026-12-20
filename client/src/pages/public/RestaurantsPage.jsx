import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, X, SlidersHorizontal, Star, Clock, Check } from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import categoryService from '../../services/categoryService';
import SearchBar from '../../components/common/SearchBar';
import RestaurantCard from '../../components/restaurant/RestaurantCard';
import Pagination from '../../components/common/Pagination';
import EmptyState from '../../components/common/EmptyState';
import Toast from '../../components/common/Toast';

const SORT_OPTIONS = [
  { label: 'Rating (High to Low)', value: 'rating' },
  { label: 'Fastest Delivery', value: 'deliveryTime' },
  { label: 'Cost: Low to High', value: 'cost_asc' },
  { label: 'Cost: High to Low', value: 'cost_desc' },
];

const RATING_FILTERS = [
  { label: 'All Ratings', value: '' },
  { label: '3.0+', value: '3' },
  { label: '4.0+', value: '4' },
  { label: '4.5+', value: '4.5' },
];

const POPULAR_CUISINES = [
  'Biryani',
  'North Indian',
  'South Indian',
  'Chinese',
  'Pizza',
  'Burger',
  'Gujarati',
  'Fast Food',
  'Desserts',
  'Beverages',
];

const RestaurantsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL Query values
  const urlSearch = searchParams.get('search') || '';
  const urlCuisine = searchParams.get('cuisine') || '';
  const urlRating = searchParams.get('rating') || '';
  const urlVeg = searchParams.get('veg') === 'true';
  const urlSort = searchParams.get('sort') || 'rating';
  const urlPage = parseInt(searchParams.get('page') || '1', 10);

  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Update query params helper
  const updateQuery = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === undefined || value === null || value === '' || value === false) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  // Fetch categories for filter
  useEffect(() => {
    categoryService.getAll()
      .then((res) => {
        const catList = res?.data || res;
        if (Array.isArray(catList)) setCategories(catList);
      })
      .catch(() => {
        // Fallback to popular cuisines if API is not yet populated
      });
  }, []);

  const fetchRestaurants = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page: urlPage,
        limit: 9,
      };
      if (urlSearch) params.search = urlSearch;
      if (urlCuisine) params.cuisine = urlCuisine;
      if (urlRating) params.rating = urlRating;
      if (urlVeg) params.isVeg = true;
      if (urlSort) params.sort = urlSort;

      const res = await restaurantService.getAll(params);
      const data = res?.data || res;

      if (data?.restaurants) {
        setRestaurants(data.restaurants);
        setTotal(data.total || data.restaurants.length);
        setTotalPages(data.pages || 1);
      } else if (Array.isArray(data)) {
        setRestaurants(data);
        setTotal(data.length);
        setTotalPages(Math.ceil(data.length / 9) || 1);
      } else {
        setRestaurants([]);
      }
    } catch (err) {
      setToast({ message: err?.message || 'Failed to load restaurants', type: 'error' });
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  }, [urlPage, urlSearch, urlCuisine, urlRating, urlVeg, urlSort]);

  useEffect(() => {
    fetchRestaurants();
  }, [fetchRestaurants]);

  const activeFilterCount = (urlCuisine ? 1 : 0) + (urlRating ? 1 : 0) + (urlVeg ? 1 : 0) + (urlSort !== 'rating' ? 1 : 0);

  const clearAllFilters = () => {
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-8 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header and Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-[#4B1416]">All Restaurants</h1>
            <p className="text-gray-500 text-sm mt-1">
              Showing {total} {total === 1 ? 'place' : 'places'} ready to deliver delicious food
            </p>
          </div>
          <div className="w-full md:w-80">
            <SearchBar
              defaultValue={urlSearch}
              onSearch={(val) => updateQuery('search', val)}
              placeholder="Search restaurants..."
            />
          </div>
        </div>

        {/* Desktop Filter Pills */}
        <div className="hidden lg:flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {/* Veg toggle */}
            <button
              onClick={() => updateQuery('veg', !urlVeg)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                urlVeg
                  ? 'bg-green-100 text-green-800 border-green-500 shadow-sm'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full border border-green-600 flex items-center justify-center p-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-green-600 block"></span>
              </span>
              Pure Veg
            </button>

            {/* Rating Pills */}
            <div className="flex items-center gap-1 border-l border-gray-200 pl-2">
              {RATING_FILTERS.map((r) => (
                <button
                  key={r.value}
                  onClick={() => updateQuery('rating', r.value)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    urlRating === r.value
                      ? 'bg-[#4B1416] text-white border-[#4B1416]'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {r.value && <Star className="w-3 h-3 fill-amber-400 text-amber-400" />}
                  {r.label}
                </button>
              ))}
            </div>

            {/* Cuisine Select / Pills */}
            <div className="border-l border-gray-200 pl-2 flex items-center gap-1">
              <select
                value={urlCuisine}
                onChange={(e) => updateQuery('cuisine', e.target.value)}
                aria-label="Filter by Cuisine"
                className="text-xs bg-white border border-gray-200 rounded-full px-3 py-1.5 text-gray-700 font-medium focus:ring-1 focus:ring-[#B4691F] outline-none"
              >
                <option value="">All Cuisines</option>
                {(categories.length > 0 ? categories.map((c) => c.name) : POPULAR_CUISINES).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Sort by:</span>
            <select
              value={urlSort}
              onChange={(e) => updateQuery('sort', e.target.value)}
              aria-label="Sort restaurants by"
              className="text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-gray-800 font-medium focus:ring-1 focus:ring-[#B4691F] outline-none"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>

            {activeFilterCount > 0 && (
              <button
                onClick={clearAllFilters}
                className="text-xs text-[#B4691F] hover:underline font-semibold ml-2"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Mobile Filter Button */}
        <div className="flex lg:hidden items-center justify-between gap-2 bg-white p-3 rounded-xl shadow-sm border border-slate-100">
          <button
            onClick={() => setMobileFilterOpen(true)}
            className="flex items-center gap-2 bg-[#4B1416] text-white px-4 py-2 rounded-lg text-xs font-semibold"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button>

          <select
            value={urlSort}
            onChange={(e) => updateQuery('sort', e.target.value)}
            aria-label="Sort restaurants by"
            className="text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-800 font-medium"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        {/* Mobile Drawer */}
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex">
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMobileFilterOpen(false)} />
            <div className="relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl p-6 overflow-y-auto flex flex-col justify-between">
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b">
                  <h3 className="text-lg font-bold text-[#4B1416]">Filters & Sort</h3>
                  <button onClick={() => setMobileFilterOpen(false)} aria-label="Close filters">
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                </div>

                {/* Pure Veg */}
                <div>
                  <label className="text-sm font-semibold text-gray-800 block mb-2">Diet Preference</label>
                  <button
                    onClick={() => updateQuery('veg', !urlVeg)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border text-sm font-medium ${
                      urlVeg ? 'bg-green-50 border-green-500 text-green-800' : 'border-gray-200 text-gray-700'
                    }`}
                  >
                    <span>Pure Veg Only</span>
                    {urlVeg && <Check className="w-4 h-4 text-green-600" />}
                  </button>
                </div>

                {/* Rating */}
                <div>
                  <label className="text-sm font-semibold text-gray-800 block mb-2">Minimum Rating</label>
                  <div className="grid grid-cols-2 gap-2">
                    {RATING_FILTERS.map((r) => (
                      <button
                        key={r.value}
                        onClick={() => updateQuery('rating', r.value)}
                        className={`p-2.5 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1 ${
                          urlRating === r.value
                            ? 'bg-[#4B1416] text-white border-[#4B1416]'
                            : 'border-gray-200 text-gray-700'
                        }`}
                      >
                        {r.value && <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />}
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cuisines */}
                <div>
                  <label className="text-sm font-semibold text-gray-800 block mb-2">Cuisine</label>
                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                    <button
                      onClick={() => updateQuery('cuisine', '')}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                        !urlCuisine ? 'bg-[#B4691F] text-white border-[#B4691F]' : 'border-gray-200 text-gray-700'
                      }`}
                    >
                      All
                    </button>
                    {(categories.length > 0 ? categories.map((c) => c.name) : POPULAR_CUISINES).map((c) => (
                      <button
                        key={c}
                        onClick={() => updateQuery('cuisine', c)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border ${
                          urlCuisine === c ? 'bg-[#B4691F] text-white border-[#B4691F]' : 'border-gray-200 text-gray-700'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t flex gap-3">
                <button
                  onClick={clearAllFilters}
                  className="w-1/2 py-2.5 text-xs font-bold border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50"
                >
                  Clear All
                </button>
                <button
                  onClick={() => setMobileFilterOpen(false)}
                  className="w-1/2 py-2.5 text-xs font-bold bg-[#4B1416] text-white rounded-xl shadow-md"
                >
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-100 p-4 animate-pulse space-y-4">
                <div className="h-44 bg-slate-200 rounded-xl w-full"></div>
                <div className="space-y-2">
                  <div className="h-5 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-3.5 bg-slate-200 rounded w-1/2"></div>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-100">
                  <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                </div>
              </div>
            ))}
          </div>
        ) : restaurants.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {restaurants.map((restaurant) => (
                <RestaurantCard key={restaurant._id} restaurant={restaurant} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="pt-8 flex justify-center">
                <Pagination
                  currentPage={urlPage}
                  totalPages={totalPages}
                  onPageChange={(page) => updateQuery('page', page)}
                />
              </div>
            )}
          </>
        ) : (
          <EmptyState
            title="No restaurants found"
            description="Try modifying your search or removing some filters to find great options."
            actionText="Clear All Filters"
            onAction={clearAllFilters}
          />
        )}
      </div>
    </div>
  );
};

export default RestaurantsPage;
