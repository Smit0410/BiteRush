const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const Dish = require('../models/Dish');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const sendNotification = require('../utils/sendNotification');
const { buildWeeklyRevenue, calculateCompletionRate } = require('../utils/analyticsHelpers');

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const PHONE_RE = /^[6-9]\d{9}$/;

const asString = (value) => (typeof value === 'string' ? value.trim() : '');

const normalizeCuisines = (value) => {
  if (Array.isArray(value)) {
    return [...new Set(value.map((item) => asString(item)).filter(Boolean))];
  }
  if (typeof value === 'string') {
    return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))];
  }
  return [];
};

// Only whitelisted fields can be written by an owner. Approval flags, ratings,
// slugs and ownership are controlled by the platform.
const buildRestaurantPayload = (body = {}) => {
  const address = body.address || {};
  const hours = body.openingHours || {};
  const payload = {};

  if (body.name !== undefined) payload.name = asString(body.name);
  if (body.description !== undefined) payload.description = asString(body.description);
  if (body.cuisineType !== undefined) payload.cuisineType = normalizeCuisines(body.cuisineType);
  if (body.phone !== undefined) payload.phone = asString(body.phone);
  if (body.email !== undefined) payload.email = asString(body.email).toLowerCase();
  if (body.logo !== undefined) payload.logo = asString(body.logo);
  if (body.coverImage !== undefined) payload.coverImage = asString(body.coverImage);
  if (body.minOrder !== undefined) payload.minOrder = Number(body.minOrder) || 0;
  if (body.deliveryFee !== undefined) payload.deliveryFee = Number(body.deliveryFee) || 0;
  if (body.deliveryTime !== undefined) payload.deliveryTime = asString(body.deliveryTime);
  if (body.isActive !== undefined) payload.isActive = body.isActive === true || body.isActive === 'true';

  payload.address = {
    line1: asString(address.line1 ?? body.line1),
    line2: asString(address.line2 ?? body.line2),
    area: asString(address.area ?? body.area),
    city: asString(address.city ?? body.city) || 'Ahmedabad',
    pincode: asString(address.pincode ?? body.pincode),
  };

  if (address.coordinates && (address.coordinates.lat || address.coordinates.lng)) {
    payload.address.coordinates = {
      lat: Number(address.coordinates.lat) || 0,
      lng: Number(address.coordinates.lng) || 0,
    };
  }

  payload.openingHours = {
    open: asString(hours.open ?? body.openTime) || '10:00',
    close: asString(hours.close ?? body.closeTime) || '22:00',
    days: Array.isArray(hours.days) && hours.days.length
      ? hours.days.map(asString).filter(Boolean)
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  };

  return payload;
};

const validateRestaurant = (payload, { partial = false } = {}) => {
  if (!partial || payload.name !== undefined) {
    if (!payload.name) throw new ApiError(400, 'Restaurant name is required');
    if (payload.name.length < 3) throw new ApiError(400, 'Restaurant name must be at least 3 characters');
  }

  if (payload.address) {
    if (!payload.address.line1) throw new ApiError(400, 'Street / building address is required');
    if (!payload.address.area) throw new ApiError(400, 'Area / locality is required');
    if (payload.address.pincode && !/^\d{6}$/.test(payload.address.pincode)) {
      throw new ApiError(400, 'Pincode must be 6 digits');
    }
  }

  if (payload.cuisineType && payload.cuisineType.length === 0) {
    throw new ApiError(400, 'Select at least one cuisine type');
  }

  if (payload.phone && !PHONE_RE.test(payload.phone)) {
    throw new ApiError(400, 'Enter a valid 10-digit Indian contact number');
  }

  if (payload.email && !EMAIL_RE.test(payload.email)) {
    throw new ApiError(400, 'Enter a valid restaurant email');
  }

  if (payload.deliveryFee !== undefined && payload.deliveryFee < 0) {
    throw new ApiError(400, 'Delivery fee cannot be negative');
  }

  if (payload.minOrder !== undefined && payload.minOrder < 0) {
    throw new ApiError(400, 'Minimum order cannot be negative');
  }
};

// Owner contact details are only included for admins. Public shoppers get the
// restaurant profile without the owner's name, email or phone number.
const withOwner = (query) => query.populate('owner', 'name email phone');

// @desc    Create restaurant (restaurant owner or admin)
const createRestaurant = asyncHandler(async (req, res) => {
  const payload = buildRestaurantPayload(req.body);
  validateRestaurant(payload);

  if (req.user.role !== 'admin') {
    const existing = await Restaurant.findOne({ owner: req.user._id });
    if (existing) {
      throw new ApiError(
        409,
        `You already have a registered restaurant "${existing.name}". Update its profile instead of creating another one.`
      );
    }
  }

  // New registrations always start unapproved so a Super Admin must review them.
  const restaurant = await Restaurant.create({
    ...payload,
    owner: req.user._id,
    isApproved: req.user.role === 'admin' ? req.body.isApproved === true : false,
    isActive: payload.isActive !== false,
    rejectionReason: '',
  });

  if (req.user.role !== 'admin') {
    await sendNotification(req.user._id, {
      title: 'Registration Submitted',
      message: `Your restaurant "${restaurant.name}" is pending Super Admin approval.`,
      type: 'system',
    });
  }

  res
    .status(201)
    .json(
      new ApiResponse(
        201,
        restaurant,
        'Restaurant registered successfully! It is now pending Super Admin approval.'
      )
    );
});

// @desc    List restaurants. Guests see approved + active only; admins can filter.
const getAllRestaurants = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
  const skip = (page - 1) * limit;
  const { search, cuisine, rating, sort } = req.query;
  const isAdmin = req.user?.role === 'admin';

  const filter = {};

  if (isAdmin) {
    if (req.query.isApproved !== undefined && req.query.isApproved !== '') {
      filter.isApproved = req.query.isApproved === true || req.query.isApproved === 'true';
    }
    if (req.query.isActive !== undefined && req.query.isActive !== '') {
      filter.isActive = req.query.isActive === true || req.query.isActive === 'true';
    }
  } else {
    // Customers and guests must never see unapproved or inactive restaurants.
    filter.isApproved = true;
    filter.isActive = true;
  }

  if (search) {
    const regex = { $regex: String(search).trim(), $options: 'i' };
    filter.$or = [{ name: regex }, { cuisineType: regex }, { description: regex }, { 'address.area': regex }];
  }
  if (cuisine) filter.cuisineType = { $in: [cuisine] };
  if (rating) filter.avgRating = { $gte: parseFloat(rating) };
  if (req.query.isVeg === 'true' || req.query.isVeg === true) {
    // Only show kitchens that currently have at least one available veg dish.
    const vegRestaurantIds = await Dish.distinct('restaurant', { isVeg: true, isAvailable: true });
    filter._id = { $in: vegRestaurantIds };
  }

  const sortMap = {
    rating: { avgRating: -1, totalOrders: -1 },
    deliveryTime: { deliveryTime: 1 },
    cost_asc: { minOrder: 1 },
    cost_desc: { minOrder: -1 },
    newest: { createdAt: -1 },
  };

  const total = await Restaurant.countDocuments(filter);
  let query = Restaurant.find(filter)
    .skip(skip)
    .limit(limit)
    .sort(sortMap[sort] || sortMap.rating);
  // Admins get the owner contact; public shoppers never see the owner field.
  query = isAdmin ? withOwner(query) : query.select('-owner');
  const restaurants = await query;

  res.json(
    new ApiResponse(200, {
      restaurants,
      total,
      page,
      pages: Math.max(Math.ceil(total / limit), 1),
    })
  );
});

// @desc    Get restaurant by ID (public, but pending/deactivated ones are private)
const getRestaurantById = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  let query = Restaurant.findById(req.params.id);
  if (isAdmin) query = query.populate('owner', 'name email phone');
  const restaurant = await query;
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  const ownerId = String(restaurant.owner?._id || restaurant.owner || '');
  const isOwner = Boolean(ownerId) && ownerId === String(req.user?._id || '');

  if ((!restaurant.isApproved || !restaurant.isActive) && !isOwner && !isAdmin) {
    throw new ApiError(404, 'Restaurant not found');
  }

  if (!isAdmin) {
    const payload = restaurant.toObject();
    delete payload.owner;
    return res.json(new ApiResponse(200, payload));
  }

  res.json(new ApiResponse(200, restaurant));
});

// @desc    Update restaurant (owner of that restaurant or admin)
const updateRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && restaurant.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only manage your own restaurant');
  }

  const payload = buildRestaurantPayload(req.body);
  validateRestaurant(payload, { partial: true });

  Object.assign(restaurant, payload);

  // Only an admin can change approval state.
  if (isAdmin && req.body.isApproved !== undefined) {
    restaurant.isApproved = req.body.isApproved === true || req.body.isApproved === 'true';
  }
  if (isAdmin && req.body.rejectionReason !== undefined) {
    restaurant.rejectionReason = asString(req.body.rejectionReason);
  }

  await restaurant.save();
  res.json(new ApiResponse(200, restaurant, 'Restaurant updated'));
});

// @desc    Delete restaurant (admin only) - also removes its menu
const deleteRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  await Dish.deleteMany({ restaurant: restaurant._id });
  await restaurant.deleteOne();

  res.json(new ApiResponse(200, null, 'Restaurant and its dishes deleted'));
});

// @desc    Approve restaurant (admin)
const approveRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  restaurant.isApproved = true;
  restaurant.isActive = true;
  restaurant.rejectionReason = '';
  await restaurant.save();

  await sendNotification(restaurant.owner, {
    title: 'Restaurant Approved!',
    message: `Your restaurant "${restaurant.name}" has been approved. You can now start receiving orders.`,
    type: 'system',
  });

  res.json(new ApiResponse(200, restaurant, 'Restaurant approved'));
});

// @desc    Reject restaurant (admin)
const rejectRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  restaurant.isApproved = false;
  restaurant.rejectionReason = asString(req.body?.reason) || 'Rejected by Super Admin';
  await restaurant.save();

  await sendNotification(restaurant.owner, {
    title: 'Restaurant Registration Update',
    message: `Your restaurant "${restaurant.name}" registration was not approved. ${restaurant.rejectionReason}`,
    type: 'system',
  });

  res.json(new ApiResponse(200, restaurant, 'Restaurant rejected'));
});

// @desc    Activate/deactivate restaurant (admin or owner)
const toggleRestaurantActive = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  if (req.user.role !== 'admin' && restaurant.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized');
  }

  restaurant.isActive = !restaurant.isActive;
  await restaurant.save();
  res.json(new ApiResponse(200, restaurant, `Restaurant ${restaurant.isActive ? 'activated' : 'deactivated'}`));
});

// @desc    Get my restaurant (restaurant owner). Returns null when not created yet.
const getMyRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id }).sort({ createdAt: 1 });
  res.json(
    new ApiResponse(
      200,
      restaurant || null,
      restaurant ? 'Restaurant loaded' : 'No restaurant registered yet'
    )
  );
});

// @desc    Upload restaurant logo / cover image
const uploadRestaurantImages = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, 'Create your restaurant before uploading images');

  if (!req.files?.logo?.length && !req.files?.coverImage?.length) {
    throw new ApiError(400, 'Please choose a logo or cover image to upload');
  }

  if (req.files?.logo?.length) {
    restaurant.logo = `/uploads/${req.files.logo[0].filename}`;
  }
  if (req.files?.coverImage?.length) {
    restaurant.coverImage = `/uploads/${req.files.coverImage[0].filename}`;
  }

  await restaurant.save();
  res.json(new ApiResponse(200, restaurant, 'Images uploaded'));
});

// @desc    Get restaurant analytics
const getRestaurantAnalytics = asyncHandler(async (req, res) => {
  const restaurantId = req.params.id;
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  if (req.user.role !== 'admin' && restaurant.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized');
  }

  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);
  startDate.setDate(startDate.getDate() - 6);

  const orders = await Order.find({
    restaurant: restaurantId,
    status: 'delivered',
    createdAt: { $gte: startDate },
  }).lean();

  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const totalOrders = orders.length;
  const weeklyData = buildWeeklyRevenue(orders, new Date());

  const [allOrdersCount, deliveredOrdersCount] = await Promise.all([
    Order.countDocuments({ restaurant: restaurantId }),
    Order.countDocuments({ restaurant: restaurantId, status: 'delivered' }),
  ]);
  const completionRate = calculateCompletionRate(allOrdersCount, deliveredOrdersCount);

  const topDishes = await Order.aggregate([
    { $match: { restaurant: restaurant._id, status: 'delivered' } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.name',
        totalOrdered: { $sum: '$items.qty' },
        revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } },
      },
    },
    { $sort: { totalOrdered: -1 } },
    { $limit: 5 },
  ]);

  res.json(
    new ApiResponse(200, {
      totalRevenue,
      totalOrders,
      avgOrderValue: totalOrders ? (totalRevenue / totalOrders).toFixed(2) : 0,
      completionRate,
      weeklyData,
      topDishes,
    })
  );
});

module.exports = {
  createRestaurant, getAllRestaurants, getRestaurantById, updateRestaurant,
  deleteRestaurant, approveRestaurant, rejectRestaurant, toggleRestaurantActive,
  getMyRestaurant, uploadRestaurantImages, getRestaurantAnalytics,
};
