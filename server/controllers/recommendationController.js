const Order = require('../models/Order');
const Dish = require('../models/Dish');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');

const DISH_FIELDS = 'name image price discountedPrice isVeg isAvailable description spiceLevel isPopular totalOrders category restaurant avgRating';

const uniqueById = (list) => {
  const seen = new Set();
  return list.filter((item) => {
    const id = String(item?._id || '');
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};

const popularDishes = async (limit = 6, excludeIds = []) =>
  Dish.find({
    isAvailable: true,
    _id: { $nin: excludeIds },
  })
    .sort({ isPopular: -1, totalOrders: -1, avgRating: -1 })
    .limit(limit)
    .populate('restaurant', 'name logo isApproved isActive')
    .lean();

const popularRestaurants = async (limit = 6) =>
  Restaurant.find({ isApproved: true, isActive: true })
    .sort({ avgRating: -1, totalOrders: -1 })
    .limit(limit)
    .select('name logo coverImage cuisineType avgRating deliveryTime minOrder deliveryFee area')
    .lean();

// @desc    Personalised recommendations from real order history
// @route   GET /api/recommendations
// @access  Public (personalised when signed in as a customer)
const getRecommendations = asyncHandler(async (req, res) => {
  const isCustomer = req.user?.role === 'customer';
  const sections = [];

  if (!isCustomer) {
    const [dishes, restaurants] = await Promise.all([popularDishes(8), popularRestaurants(6)]);
    return res.json(
      new ApiResponse(200, {
        hasHistory: false,
        personalised: false,
        sections: [
          { key: 'popular_dishes', title: 'Popular Right Now', subtitle: 'Most ordered dishes on BiteRush', type: 'dish', items: dishes },
          { key: 'popular_restaurants', title: 'Top Rated Kitchens', subtitle: 'Highest rated restaurants near you', type: 'restaurant', items: restaurants },
        ],
      })
    );
  }

  const orders = await Order.find({ customer: req.user._id })
    .sort({ createdAt: -1 })
    .limit(40)
    .populate('restaurant', 'name logo coverImage cuisineType avgRating isApproved isActive')
    .populate('items.dish', DISH_FIELDS)
    .lean();

  const deliveredOrders = orders.filter((o) => o.status === 'delivered');
  const historyOrders = deliveredOrders.length > 0 ? deliveredOrders : orders;

  if (historyOrders.length === 0) {
    const [dishes, restaurants] = await Promise.all([popularDishes(8), popularRestaurants(6)]);
    return res.json(
      new ApiResponse(200, {
        hasHistory: false,
        personalised: false,
        sections: [
          { key: 'popular_dishes', title: 'Popular Right Now', subtitle: 'Start with what Ahmedabad is ordering', type: 'dish', items: dishes },
          { key: 'popular_restaurants', title: 'Top Rated Kitchens', subtitle: 'Highest rated restaurants on BiteRush', type: 'restaurant', items: restaurants },
        ],
      })
    );
  }

  // --- Aggregate history -------------------------------------------------
  const restaurantCounts = new Map();
  const dishCounts = new Map();
  const dishById = new Map();
  const categoryCounts = new Map();

  historyOrders.forEach((order) => {
    if (order.restaurant?._id) {
      const key = String(order.restaurant._id);
      const entry = restaurantCounts.get(key) || { restaurant: order.restaurant, orders: 0 };
      entry.orders += 1;
      restaurantCounts.set(key, entry);
    }

    (order.items || []).forEach((item) => {
      const dishId = String(item.dish?._id || item.dish || '');
      if (!dishId) return;
      const entry = dishCounts.get(dishId) || {
        dish: item.dish && item.dish.name ? item.dish : null,
        name: item.name,
        image: item.image,
        qty: 0,
        lastOrderedAt: order.createdAt,
        restaurant: order.restaurant,
      };
      entry.qty += Number(item.qty) || 1;
      if (new Date(order.createdAt) > new Date(entry.lastOrderedAt)) {
        entry.lastOrderedAt = order.createdAt;
      }
      if (item.dish?.name) entry.dish = item.dish;
      dishCounts.set(dishId, entry);

      const categoryId = item.dish?.category ? String(item.dish.category) : null;
      if (categoryId) {
        categoryCounts.set(categoryId, (categoryCounts.get(categoryId) || 0) + (Number(item.qty) || 1));
      }
    });
  });

  const favouriteRestaurants = [...restaurantCounts.values()]
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 6)
    .map((entry) => ({ ...entry.restaurant, orderCount: entry.orders }));

  const orderedDishIds = [...dishCounts.keys()];

  // Fill in dish documents that were deleted or missing from the snapshot.
  const missingDishIds = [...dishCounts.entries()]
    .filter(([, entry]) => !entry.dish)
    .map(([id]) => id);

  if (missingDishIds.length > 0) {
    const dishDocs = await Dish.find({ _id: { $in: missingDishIds } })
      .populate('restaurant', 'name logo isApproved isActive')
      .lean();
    dishDocs.forEach((doc) => {
      const entry = dishCounts.get(String(doc._id));
      if (entry) entry.dish = doc;
    });
  }

  const mostOrdered = [...dishCounts.entries()]
    .filter(([, entry]) => entry.dish && entry.dish.isAvailable !== false)
    .sort((a, b) => b[1].qty - a[1].qty)
    .slice(0, 6)
    .map(([, entry]) => ({ ...entry.dish, orderCount: entry.qty }));

  // "Order again" — recently ordered dishes, newest first.
  const orderAgain = [...dishCounts.entries()]
    .filter(([, entry]) => entry.dish && entry.dish.isAvailable !== false)
    .sort((a, b) => new Date(b[1].lastOrderedAt) - new Date(a[1].lastOrderedAt))
    .slice(0, 6)
    .map(([, entry]) => ({ ...entry.dish, orderCount: entry.qty }));

  // Similar dishes: same categories as the customer's favourites.
  const topCategories = [...categoryCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id);

  let similarDishes = [];
  if (topCategories.length > 0) {
    similarDishes = await Dish.find({
      category: { $in: topCategories },
      isAvailable: true,
      _id: { $nin: orderedDishIds },
    })
      .sort({ isPopular: -1, totalOrders: -1 })
      .limit(6)
      .populate('restaurant', 'name logo isApproved isActive')
      .lean();
  }

  const recommended = uniqueById([
    ...similarDishes,
    ...(await popularDishes(6, orderedDishIds)),
  ]).slice(0, 8);

  const orderedRestaurantIds = favouriteRestaurants.map((r) => String(r._id));
  const nearby = await Restaurant.find({
    isApproved: true,
    isActive: true,
    _id: { $nin: orderedRestaurantIds },
  })
    .sort({ avgRating: -1, totalOrders: -1 })
    .limit(6)
    .select('name logo coverImage cuisineType avgRating deliveryTime minOrder deliveryFee area')
    .lean();

  if (favouriteRestaurants.length > 0) {
    sections.push({
      key: 'favourite_restaurants',
      title: 'Your Favourite Restaurants',
      subtitle: 'Kitchens you keep coming back to',
      type: 'restaurant',
      items: favouriteRestaurants,
    });
  }

  if (orderAgain.length > 0) {
    sections.push({
      key: 'order_again',
      title: 'Order Again',
      subtitle: 'Pick up where you left off',
      type: 'dish',
      items: orderAgain,
    });
  }

  if (mostOrdered.length > 0) {
    sections.push({
      key: 'most_ordered',
      title: 'Your Most Ordered Dishes',
      subtitle: 'The regulars on your receipt',
      type: 'dish',
      items: mostOrdered,
    });
  }

  if (recommended.length > 0) {
    sections.push({
      key: 'recommended',
      title: 'Recommended For You',
      subtitle: 'Based on the cuisines you love',
      type: 'dish',
      items: recommended,
    });
  }

  if (nearby.length > 0) {
    sections.push({
      key: 'popular_near_you',
      title: 'Popular Near You',
      subtitle: 'Highly rated kitchens in Ahmedabad',
      type: 'restaurant',
      items: nearby,
    });
  }

  res.json(
    new ApiResponse(200, {
      hasHistory: true,
      personalised: true,
      stats: {
        totalOrders: historyOrders.length,
        uniqueRestaurants: restaurantCounts.size,
        uniqueDishes: dishCounts.size,
      },
      sections,
    })
  );
});

module.exports = { getRecommendations };
