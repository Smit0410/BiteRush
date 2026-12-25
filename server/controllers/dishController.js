const mongoose = require('mongoose');
const Dish = require('../models/Dish');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

const SPICE_LEVELS = { mild: 'mild', medium: 'medium', spicy: 'spicy', 'extra spicy': 'spicy', hot: 'spicy' };

// The client form sends human labels ("Medium", "Extra Spicy") while the schema
// only accepts lowercase enum values. Normalising here fixes dish creation.
const normalizeSpiceLevel = (value) => {
  const key = String(value ?? '')
    .trim()
    .toLowerCase();
  return SPICE_LEVELS[key] || 'medium';
};

// multipart/form-data sends booleans as strings; Mongoose casts "false" to true.
const toBoolean = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return fallback;
};

const toNumber = (value) => {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const buildDishPayload = (body = {}) => {
  const payload = {};

  if (body.name !== undefined) payload.name = String(body.name).trim();
  if (body.description !== undefined) payload.description = String(body.description).trim();

  if (body.category !== undefined) {
    if (body.category === '' || body.category === null) {
      payload.category = null;
    } else if (mongoose.isValidObjectId(body.category)) {
      payload.category = body.category;
    } else {
      throw new ApiError(400, 'Selected food category is invalid');
    }
  }

  if (body.price !== undefined) payload.price = toNumber(body.price);
  if (body.discountedPrice !== undefined) {
    const discounted = toNumber(body.discountedPrice);
    payload.discountedPrice = discounted && discounted > 0 ? discounted : null;
  }

  if (body.image !== undefined) payload.image = String(body.image).trim();
  if (body.isVeg !== undefined) payload.isVeg = toBoolean(body.isVeg, true);
  if (body.isAvailable !== undefined) payload.isAvailable = toBoolean(body.isAvailable, true);
  if (body.isPopular !== undefined) payload.isPopular = toBoolean(body.isPopular, false);
  if (body.preparationTime !== undefined) payload.preparationTime = toNumber(body.preparationTime);
  if (body.spiceLevel !== undefined) payload.spiceLevel = normalizeSpiceLevel(body.spiceLevel);
  if (body.tags !== undefined && Array.isArray(body.tags)) payload.tags = body.tags.map(String);

  return payload;
};

const validateDish = (payload, { partial = false } = {}) => {
  if (!partial || payload.name !== undefined) {
    if (!payload.name) throw new ApiError(400, 'Dish name is required');
    if (payload.name.length < 2) throw new ApiError(400, 'Dish name must be at least 2 characters');
  }

  if (!partial || payload.price !== undefined) {
    if (payload.price === undefined) throw new ApiError(400, 'Dish price is required');
    if (payload.price <= 0) throw new ApiError(400, 'Dish price must be greater than 0');
  }

  if (payload.discountedPrice && payload.price && payload.discountedPrice >= payload.price) {
    throw new ApiError(400, 'Discounted price must be lower than the base price');
  }

  if (payload.preparationTime !== undefined && payload.preparationTime < 1) {
    throw new ApiError(400, 'Preparation time must be at least 1 minute');
  }
};

const findOwnedRestaurant = async (user) => Restaurant.findOne({ owner: user._id });

// @desc    Create dish
const createDish = asyncHandler(async (req, res) => {
  const payload = buildDishPayload(req.body);
  validateDish(payload);

  let restaurant;
  if (req.user.role === 'admin') {
    if (!req.body.restaurant) throw new ApiError(400, 'Restaurant is required');
    restaurant = await Restaurant.findById(req.body.restaurant);
  } else {
    restaurant = await findOwnedRestaurant(req.user);
  }

  if (!restaurant) {
    throw new ApiError(
      400,
      req.user.role === 'admin'
        ? 'Restaurant not found'
        : 'Register your restaurant before adding dishes'
    );
  }

  if (req.file) payload.image = `/uploads/${req.file.filename}`;

  const dish = await Dish.create({ ...payload, restaurant: restaurant._id });
  const populated = await Dish.findById(dish._id).populate('category', 'name slug');

  res.status(201).json(new ApiResponse(201, populated, 'Dish created successfully'));
});

// @desc    Get all dishes (public search, or full list for admins)
const getAllDishes = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;
  const { search, category, isVeg, restaurant, isAvailable } = req.query;
  const isAdmin = req.user?.role === 'admin';

  const filter = {};
  if (search) filter.name = { $regex: String(search).trim(), $options: 'i' };
  if (category) filter.category = category;
  if (restaurant) filter.restaurant = restaurant;
  if (isVeg !== undefined && isVeg !== '') filter.isVeg = isVeg === 'true' || isVeg === true;
  if (isAdmin && isAvailable !== undefined && isAvailable !== '') {
    filter.isAvailable = isAvailable === 'true' || isAvailable === true;
  }

  if (!isAdmin) {
    // Customers only ever see available dishes from approved, active kitchens.
    filter.isAvailable = true;
    const visible = await Restaurant.find({ isApproved: true, isActive: true }).select('_id');
    const visibleIds = visible.map((r) => r._id);
    filter.restaurant = restaurant || { $in: visibleIds };
    if (restaurant && !visibleIds.some((id) => id.toString() === String(restaurant))) {
      filter.restaurant = { $in: [] };
    }
  }

  const total = await Dish.countDocuments(filter);
  const dishes = await Dish.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ isPopular: -1, createdAt: -1 })
    .populate('category', 'name')
    .populate('restaurant', 'name');

  res.json(new ApiResponse(200, { dishes, total, page, pages: Math.max(Math.ceil(total / limit), 1) }));
});

// @desc    Get dish by ID
const getDishById = asyncHandler(async (req, res) => {
  const dish = await Dish.findById(req.params.id)
    .populate('category', 'name')
    .populate('restaurant', 'name logo isApproved isActive owner');

  if (!dish) throw new ApiError(404, 'Dish not found');

  const isPrivileged =
    req.user?.role === 'admin' ||
    (req.user && dish.restaurant?.owner?.toString() === req.user._id.toString());

  if (!isPrivileged && (!dish.restaurant?.isApproved || !dish.restaurant?.isActive)) {
    throw new ApiError(404, 'Dish not found');
  }

  const payload = dish.toObject();
  // Do not expose the restaurant owner's user id on a public dish response.
  if (!isPrivileged && payload.restaurant) delete payload.restaurant.owner;

  res.json(new ApiResponse(200, payload));
});

// @desc    Get dishes for a restaurant (owner/admin see unavailable items too)
const getDishesByRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.restaurantId);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  const isOwner = req.user && restaurant.owner?.toString() === req.user._id.toString();
  const isAdmin = req.user?.role === 'admin';

  if (!isOwner && !isAdmin && (!restaurant.isApproved || !restaurant.isActive)) {
    return res.json(new ApiResponse(200, [], 'Restaurant is not accepting orders'));
  }

  const filter = { restaurant: restaurant._id };
  if (!isOwner && !isAdmin) filter.isAvailable = true;

  const dishes = await Dish.find(filter)
    .sort({ isPopular: -1, createdAt: -1 })
    .populate('category', 'name slug');

  res.json(new ApiResponse(200, dishes));
});

// @desc    Update dish (owner of the dish's restaurant or admin)
const updateDish = asyncHandler(async (req, res) => {
  const dish = await Dish.findById(req.params.id).populate('restaurant');
  if (!dish) throw new ApiError(404, 'Dish not found');

  const isAdmin = req.user.role === 'admin';
  const restaurant = dish.restaurant;
  if (!restaurant) throw new ApiError(400, 'Dish is not linked to a restaurant');
  if (!isAdmin && restaurant.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only manage dishes from your own restaurant');
  }

  const payload = buildDishPayload(req.body);
  validateDish(payload, { partial: true });

  if (req.file) payload.image = `/uploads/${req.file.filename}`;

  // Moving a dish to another restaurant is an admin-only operation.
  if (isAdmin && req.body.restaurant) {
    if (!mongoose.isValidObjectId(req.body.restaurant)) {
      throw new ApiError(400, 'Restaurant reference is invalid');
    }
    payload.restaurant = req.body.restaurant;
  }

  Object.assign(dish, payload);
  await dish.save();

  const populated = await Dish.findById(dish._id)
    .populate('category', 'name slug')
    .populate('restaurant', 'name logo');

  res.json(new ApiResponse(200, populated, 'Dish updated successfully'));
});

// @desc    Delete dish (owner of the dish's restaurant or admin)
const deleteDish = asyncHandler(async (req, res) => {
  const dish = await Dish.findById(req.params.id).populate('restaurant');
  if (!dish) throw new ApiError(404, 'Dish not found');

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && dish.restaurant?.owner?.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only delete dishes from your own restaurant');
  }

  await dish.deleteOne();
  res.json(new ApiResponse(200, null, 'Dish deleted'));
});

// Shared guard for the availability endpoints
const loadDishForOwner = async (req) => {
  const dish = await Dish.findById(req.params.id).populate('restaurant');
  if (!dish) throw new ApiError(404, 'Dish not found');

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && dish.restaurant?.owner?.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only manage dishes from your own restaurant');
  }
  return dish;
};

// @desc    Toggle dish availability
const toggleAvailability = asyncHandler(async (req, res) => {
  const dish = await loadDishForOwner(req);
  dish.isAvailable = !dish.isAvailable;
  await dish.save();
  res.json(
    new ApiResponse(200, dish, `Dish marked as ${dish.isAvailable ? 'available' : 'unavailable'}`)
  );
});

// @desc    Explicitly set dish availability (JSON body, used by dashboard toggles)
const setAvailability = asyncHandler(async (req, res) => {
  const dish = await loadDishForOwner(req);
  const nextValue = toBoolean(req.body?.isAvailable, !dish.isAvailable);
  dish.isAvailable = nextValue;
  await dish.save();
  res.json(new ApiResponse(200, dish, `Dish marked as ${nextValue ? 'available' : 'unavailable'}`));
});

module.exports = {
  createDish, getAllDishes, getDishById, getDishesByRestaurant,
  updateDish, deleteDish, toggleAvailability, setAvailability,
};
