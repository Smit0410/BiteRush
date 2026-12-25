import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Star, Clock, MapPin, IndianRupee, Heart, ShoppingBag, ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react';
import restaurantService from '../../services/restaurantService';
import dishService from '../../services/dishService';
import userService from '../../services/userService';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import Spinner from '../../components/common/Spinner';
import DishCard from '../../components/dish/DishCard';
import Badge from '../../components/common/Badge';
import Toast from '../../components/common/Toast';
import EmptyState from '../../components/common/EmptyState';
import getImageUrl, { DEFAULT_RESTAURANT_COVER } from '../../utils/imageUrl';
import { formatDeliveryTime } from '../../utils/deliveryTime';

const RestaurantDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { items = [], total = 0, restaurant: cartRestaurant } = useCart() || {};

  const [restaurant, setRestaurant] = useState(null);
  const [dishes, setDishes] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  const [isFavourite, setIsFavourite] = useState(false);
  const [loading, setLoading] = useState(true);
  const [favLoading, setFavLoading] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchRestaurantData = async () => {
      try {
        setLoading(true);
        const [resData, dishesData] = await Promise.all([
          restaurantService.getById(id),
          dishService.getByRestaurant(id),
        ]);

        const r = resData?.data || resData;
        const d = dishesData?.data || dishesData;

        setRestaurant(r);
        setDishes(Array.isArray(d) ? d : []);

        // Check if favourite
        if (user?.favouriteRestaurants) {
          const isFav = user.favouriteRestaurants.some(
            (fav) => (typeof fav === 'string' ? fav === id : fav._id === id)
          );
          setIsFavourite(isFav);
        }
      } catch (err) {
        setToast({ message: err?.message || 'Failed to load restaurant details', type: 'error' });
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchRestaurantData();
    }
  }, [id, user]);

  // Group dishes by category
  const categoriesWithDishes = useMemo(() => {
    const map = {};
    dishes.forEach((dish) => {
      const catName = dish.category?.name || 'Main Menu';
      if (!map[catName]) {
        map[catName] = [];
      }
      map[catName].push(dish);
    });

    const categoryNames = Object.keys(map);
    if (categoryNames.length > 0 && !activeCategory) {
      setActiveCategory(categoryNames[0]);
    }

    return map;
  }, [dishes, activeCategory]);

  const toggleFavourite = async () => {
    if (!isAuthenticated) {
      setToast({ message: 'Please login to save favourites', type: 'error' });
      navigate('/login');
      return;
    }

    try {
      setFavLoading(true);
      if (isFavourite) {
        await userService.removeFavourite(id);
        setIsFavourite(false);
        setToast({ message: 'Removed from favourites', type: 'success' });
      } else {
        await userService.addFavourite(id);
        setIsFavourite(true);
        setToast({ message: 'Added to favourites', type: 'success' });
      }
    } catch (err) {
      setToast({ message: err?.message || 'Failed to update favourite', type: 'error' });
    } finally {
      setFavLoading(false);
    }
  };

  const scrollToCategory = (catName) => {
    setActiveCategory(catName);
    const element = document.getElementById(`category-${catName}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const isCurrentCartFromThisRestaurant = cartRestaurant?._id === id;
  const fallbackCoverUrl = getImageUrl(DEFAULT_RESTAURANT_COVER);
  const coverImageUrl = getImageUrl(restaurant?.coverImage) || fallbackCoverUrl;
  const logoUrl = getImageUrl(restaurant?.logo);
  const cartItemCount = items.reduce((acc, item) => acc + (item.quantity || item.qty || 1), 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-[#FBF5E9] flex items-center justify-center p-4">
        <EmptyState
          title="Restaurant Not Found"
          description="The restaurant you are looking for does not exist or has been removed."
          actionText="Browse Restaurants"
          onAction={() => navigate('/restaurants')}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF5E9] pb-24 md:pb-12">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* Cover Image Header */}
      <div className="relative h-72 sm:h-80 md:h-96 w-full bg-slate-900 overflow-hidden">
        {coverImageUrl ? (
          <img
            src={coverImageUrl}
            alt={restaurant.name}
            onError={(e) => {
              if (e.currentTarget.src !== fallbackCoverUrl) e.currentTarget.src = fallbackCoverUrl;
            }}
            className="w-full h-full object-cover opacity-60"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-[#4B1416] via-amber-900 to-[#4B1416] opacity-80" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

        {/* Back and Fav Buttons */}
        <div className="absolute top-4 left-4 right-4 max-w-7xl mx-auto flex items-center justify-between z-10">
          <button
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-white flex items-center justify-center transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            onClick={toggleFavourite}
            disabled={favLoading}
            aria-label="Toggle favourite"
            className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md flex items-center justify-center transition"
          >
            <Heart
              className={`w-5 h-5 transition-colors ${
                isFavourite ? 'fill-red-500 text-red-500' : 'text-white'
              }`}
            />
          </button>
        </div>

        {/* Restaurant Header Info Overlay */}
        <div className="absolute bottom-4 left-4 right-4 max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end gap-4 text-white">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white p-1 shadow-2xl flex-shrink-0 overflow-hidden border-2 border-white/20">
            {logoUrl && !logoFailed ? (
              <img
                src={logoUrl}
                alt={restaurant.name}
                onError={() => setLogoFailed(true)}
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              <div className="w-full h-full bg-[#4B1416] rounded-xl flex items-center justify-center font-bold text-2xl text-white">
                {restaurant.name?.charAt(0) || 'R'}
              </div>
            )}
          </div>

          <div className="flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold">{restaurant.name}</h1>
              <Badge variant={restaurant.isActive ? 'success' : 'error'}>
                {restaurant.isActive ? 'Open Now' : 'Closed'}
              </Badge>
            </div>
            <p className="text-sm text-gray-300">
              {Array.isArray(restaurant.cuisineType)
                ? restaurant.cuisineType.join(', ')
                : restaurant.cuisineType || 'Multi-Cuisine'}
            </p>
            <p className="text-xs text-gray-300 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {restaurant.openingHours?.open || '09:00 AM'} - {restaurant.openingHours?.close || '11:00 PM'}
            </p>
          </div>
        </div>
      </div>

      {/* Info Bar */}
      <div className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-gray-600">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-6 divide-x divide-gray-200">
            <div className="flex items-center gap-1.5 font-bold text-gray-900">
              <span className="flex items-center gap-1 bg-green-600 text-white px-2 py-0.5 rounded text-xs">
                {(Number(restaurant.avgRating) || 0).toFixed(1)} <Star className="w-3 h-3 fill-white" />
              </span>
              <span className="text-xs text-gray-400 font-normal">({restaurant.totalReviews ?? restaurant.totalRatings ?? 0} reviews)</span>
            </div>
            <div className="flex items-center gap-1.5 pl-4 sm:pl-6 font-medium text-gray-800">
              <Clock className="w-4 h-4 text-[#B4691F]" />
              <span>{formatDeliveryTime(restaurant.deliveryTime)}</span>
            </div>
            <div className="flex items-center gap-1.5 pl-4 sm:pl-6 font-medium text-gray-800">
              <IndianRupee className="w-4 h-4 text-gray-500" />
              <span>Min. Order ₹{restaurant.minOrder ?? 0}</span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 pl-6 font-medium text-gray-800">
              <span>Delivery Fee: ₹{restaurant.deliveryFee ?? 0}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-gray-500 text-xs">
            <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            <span className="truncate max-w-xs">{restaurant.address?.line1 || restaurant.address?.area || 'Ahmedabad, Gujarat'}</span>
          </div>
        </div>
      </div>

      {/* Menu Content: Two Columns */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Column: Sticky Categories */}
          <div className="lg:w-64 flex-shrink-0">
            <div className="lg:sticky lg:top-20 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-1 overflow-x-auto lg:overflow-visible flex lg:flex-col gap-2 lg:gap-1">
              <h3 className="hidden lg:block text-xs uppercase tracking-wider font-bold text-gray-400 px-3 py-2">
                Menu Categories ({Object.keys(categoriesWithDishes).length})
              </h3>
              {Object.keys(categoriesWithDishes).map((catName) => (
                <button
                  key={catName}
                  onClick={() => scrollToCategory(catName)}
                  className={`text-left text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl whitespace-nowrap transition-all flex items-center justify-between ${
                    activeCategory === catName
                      ? 'bg-[#4B1416] text-white shadow-sm'
                      : 'text-gray-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{catName}</span>
                  <span
                    className={`ml-2 text-xs rounded-full px-2 py-0.5 ${
                      activeCategory === catName ? 'bg-white/20 text-white' : 'bg-slate-100 text-gray-500'
                    }`}
                  >
                    {categoriesWithDishes[catName].length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: Dishes grouped by category */}
          <div className="flex-1 space-y-10">
            {Object.keys(categoriesWithDishes).length > 0 ? (
              Object.entries(categoriesWithDishes).map(([catName, dishList]) => (
                <section key={catName} id={`category-${catName}`} className="space-y-4">
                  <div className="border-b border-slate-200 pb-2">
                    <h2 className="text-xl font-bold text-[#4B1416]">{catName}</h2>
                    <p className="text-xs text-gray-400">{dishList.length} items available</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {dishList.map((dish) => (
                      <DishCard
                        key={dish._id}
                        dish={dish}
                        restaurant={restaurant}
                        onConflict={(message) => setToast({ message, type: 'error' })}
                      />
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <EmptyState
                title="No dishes available"
                description="This restaurant hasn't added dishes to their menu yet."
              />
            )}
          </div>
        </div>
      </div>

      {/* Floating Cart Bar (Mobile) */}
      {cartItemCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-[#4B1416] text-white p-4 shadow-2xl z-40 border-t border-amber-900 md:hidden animate-slide-up">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#B4691F] flex items-center justify-center font-bold text-white shadow">
                {cartItemCount}
              </div>
              <div>
                <p className="text-xs text-amber-200 uppercase font-semibold">Total Amount</p>
                <p className="text-lg font-bold">₹{total}</p>
              </div>
            </div>
            <Link
              to="/cart"
              className="bg-[#B4691F] hover:bg-[#8E4E14] text-white font-bold text-sm px-5 py-2.5 rounded-xl shadow flex items-center gap-2 transition"
            >
              <span>View Cart</span>
              <ShoppingBag className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantDetailPage;
