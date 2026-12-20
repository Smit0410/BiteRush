const DailyDeal = require('../models/DailyDeal');
const Dish = require('../models/Dish');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const sendNotification = require('../utils/sendNotification');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

const syncExpiredDeals = async () => {
  await DailyDeal.updateMany(
    { isActive: true, endDate: { $lt: new Date() } },
    { $set: { isActive: false } }
  );
};

// @desc    Active deals for the storefront
// @route   GET /api/deals
// @access  Public
const getActiveDeals = asyncHandler(async (req, res) => {
  await syncExpiredDeals();

  const now = new Date();
  const filter = {
    isActive: true,
    startDate: { $lte: now },
    endDate: { $gte: now },
  };

  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 6, 1), 24);
  const deals = await DailyDeal.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('restaurant', 'name logo coverImage area cuisineType avgRating')
    .populate('dish', 'name image price discountedPrice isVeg description isAvailable');

  res.json(new ApiResponse(200, { deals, total: deals.length }));
});

// @desc    All deals (admin, includes inactive and expired)
// @route   GET /api/admin/deals
const getAllDeals = asyncHandler(async (req, res) => {
  await syncExpiredDeals();

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const total = await DailyDeal.countDocuments();
  const deals = await DailyDeal.find()
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('restaurant', 'name logo')
    .populate('dish', 'name price image');

  res.json(new ApiResponse(200, { deals, total, page, pages: Math.ceil(total / limit) || 1 }));
});

// @desc    Create a Deal of the Day
// @route   POST /api/admin/deals
const createDeal = asyncHandler(async (req, res) => {
  const { title, description, restaurant, dish, dealPrice, startDate, endDate } = req.body;

  if (!title || !restaurant || !dish) {
    throw new ApiError(400, 'Title, restaurant and dish are required');
  }

  const [restaurantDoc, dishDoc] = await Promise.all([
    Restaurant.findById(restaurant),
    Dish.findById(dish),
  ]);

  if (!restaurantDoc) throw new ApiError(404, 'Restaurant not found');
  if (!dishDoc) throw new ApiError(404, 'Dish not found');
  if (String(dishDoc.restaurant) !== String(restaurantDoc._id)) {
    throw new ApiError(400, 'That dish does not belong to the selected restaurant');
  }

  const price = Number(dealPrice);
  const originalPrice = Number(dishDoc.discountedPrice || dishDoc.price);
  if (!Number.isFinite(price) || price <= 0) {
    throw new ApiError(400, 'Deal price must be greater than zero');
  }
  if (price >= originalPrice) {
    throw new ApiError(400, 'Deal price must be lower than the dish price');
  }

  const start = startDate ? new Date(startDate) : new Date();
  const end = endDate ? new Date(endDate) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ApiError(400, 'Invalid deal dates');
  }
  if (end <= start) throw new ApiError(400, 'End date must be after the start date');

  const deal = await DailyDeal.create({
    title: String(title).trim(),
    description: description || '',
    restaurant: restaurantDoc._id,
    dish: dishDoc._id,
    originalPrice,
    dealPrice: price,
    startDate: start,
    endDate: end,
    isActive: req.body.isActive !== false,
    createdBy: req.user._id,
  });

  const populated = await DailyDeal.findById(deal._id)
    .populate('restaurant', 'name logo coverImage')
    .populate('dish', 'name image price');

  // Let customers know a new deal is live. One notification per deal, created
  // explicitly by the admin, so it can never be duplicated by a background job.
  const customers = await User.find({ role: 'customer', isBlocked: false }).select('_id').lean();
  await Promise.all(
    customers.map((customer) =>
      sendNotification(customer._id, {
        title: 'New Deal of the Day',
        message: `${dishDoc.name} at ${restaurantDoc.name} is now ₹${price}. Order before ${end.toLocaleString('en-IN')}.`,
        type: 'reward',
        data: { dealId: String(deal._id) },
      })
    )
  );

  res.status(201).json(new ApiResponse(201, populated, 'Deal of the Day created'));
});

// @desc    Update a deal
// @route   PUT /api/admin/deals/:id
const updateDeal = asyncHandler(async (req, res) => {
  const deal = await DailyDeal.findById(req.params.id);
  if (!deal) throw new ApiError(404, 'Deal not found');

  const { title, description, dealPrice, startDate, endDate, isActive } = req.body;

  if (title !== undefined) deal.title = String(title).trim();
  if (description !== undefined) deal.description = description;
  if (isActive !== undefined) deal.isActive = Boolean(isActive);

  if (dealPrice !== undefined) {
    const price = Number(dealPrice);
    if (!Number.isFinite(price) || price <= 0) {
      throw new ApiError(400, 'Deal price must be greater than zero');
    }
    if (price >= deal.originalPrice) {
      throw new ApiError(400, 'Deal price must be lower than the dish price');
    }
    deal.dealPrice = price;
  }

  if (startDate !== undefined) deal.startDate = new Date(startDate);
  if (endDate !== undefined) deal.endDate = new Date(endDate);
  if (deal.endDate <= deal.startDate) {
    throw new ApiError(400, 'End date must be after the start date');
  }

  await deal.save();

  const populated = await DailyDeal.findById(deal._id)
    .populate('restaurant', 'name logo coverImage')
    .populate('dish', 'name image price');

  res.json(new ApiResponse(200, populated, 'Deal updated'));
});

// @desc    Delete a deal
// @route   DELETE /api/admin/deals/:id
const deleteDeal = asyncHandler(async (req, res) => {
  const deal = await DailyDeal.findByIdAndDelete(req.params.id);
  if (!deal) throw new ApiError(404, 'Deal not found');
  res.json(new ApiResponse(200, null, 'Deal deleted'));
});

module.exports = { getActiveDeals, getAllDeals, createDeal, updateDeal, deleteDeal };
