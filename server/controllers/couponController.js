const Coupon = require('../models/Coupon');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

// Restaurants owned by the signed-in owner (empty for admins).
const ownedRestaurantIds = async (user) => {
  if (user.role !== 'restaurant_owner') return [];
  const restaurants = await Restaurant.find({ owner: user._id }).select('_id').lean();
  return restaurants.map((r) => String(r._id));
};

const canManageCoupon = (coupon, user, ownerIds) => {
  if (user.role === 'admin') return true;
  if (String(coupon.createdBy || '') === String(user._id)) return true;
  return (coupon.applicableRestaurants || []).some((id) => ownerIds.includes(String(id)));
};

const createCoupon = asyncHandler(async (req, res) => {
  const payload = { ...req.body, createdBy: req.user._id };
  delete payload.restaurant;

  if (req.user.role !== 'admin') {
    const ownerIds = await ownedRestaurantIds(req.user);
    const requested = req.body.restaurant || req.body.applicableRestaurants?.[0];
    const targetId = requested ? String(requested) : ownerIds[0];
    if (!targetId || !ownerIds.includes(targetId)) {
      throw new ApiError(403, 'You can only create coupons for your own restaurant');
    }
    payload.applicableRestaurants = [targetId];
  } else if (payload.applicableRestaurants && !Array.isArray(payload.applicableRestaurants)) {
    payload.applicableRestaurants = [payload.applicableRestaurants];
  }

  const coupon = await Coupon.create(payload);
  res.status(201).json(new ApiResponse(201, coupon, 'Coupon created'));
});

const getAllCoupons = asyncHandler(async (req, res) => {
  if (req.user.role === 'admin') {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    return res.json(new ApiResponse(200, coupons));
  }

  const ownerIds = await ownedRestaurantIds(req.user);
  const coupons = await Coupon.find({
    $or: [
      { createdBy: req.user._id },
      { applicableRestaurants: { $in: ownerIds } },
    ],
  }).sort({ createdAt: -1 });
  res.json(new ApiResponse(200, coupons));
});

const getActiveCoupons = asyncHandler(async (req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    expiryDate: { $gt: now },
  }).select('-usedBy -createdBy');
  res.json(new ApiResponse(200, coupons));
});

const getCouponById = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  const ownerIds = await ownedRestaurantIds(req.user);
  if (!canManageCoupon(coupon, req.user, ownerIds)) throw new ApiError(403, 'Not authorized');
  res.json(new ApiResponse(200, coupon));
});

const updateCoupon = asyncHandler(async (req, res) => {
  const existing = await Coupon.findById(req.params.id);
  if (!existing) throw new ApiError(404, 'Coupon not found');
  const ownerIds = await ownedRestaurantIds(req.user);
  if (!canManageCoupon(existing, req.user, ownerIds)) throw new ApiError(403, 'Not authorized');

  const payload = { ...req.body };
  delete payload.createdBy;
  delete payload.restaurant;
  if (req.user.role !== 'admin') {
    // Owners cannot move a coupon to another restaurant.
    delete payload.applicableRestaurants;
  }

  const coupon = await Coupon.findByIdAndUpdate(req.params.id, payload, {
    new: true,
    runValidators: true,
  });
  res.json(new ApiResponse(200, coupon, 'Coupon updated'));
});

const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  const ownerIds = await ownedRestaurantIds(req.user);
  if (!canManageCoupon(coupon, req.user, ownerIds)) throw new ApiError(403, 'Not authorized');

  await coupon.deleteOne();
  res.json(new ApiResponse(200, null, 'Coupon deleted'));
});

const validateCoupon = asyncHandler(async (req, res) => {
  const { code, orderAmount } = req.body;
  const coupon = await Coupon.findOne({ code: code?.toUpperCase(), isActive: true });

  if (!coupon) throw new ApiError(404, 'Invalid coupon code');
  if (new Date() > coupon.expiryDate) throw new ApiError(400, 'Coupon has expired');
  if (orderAmount < coupon.minOrderAmount) {
    throw new ApiError(400, `Minimum order amount is ₹${coupon.minOrderAmount}`);
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'Coupon usage limit exceeded');
  }
  if (req.user && coupon.usedBy.includes(req.user._id)) {
    throw new ApiError(400, 'You have already used this coupon');
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = (orderAmount * coupon.discountValue) / 100;
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  } else {
    discount = coupon.discountValue;
  }

  res.json(new ApiResponse(200, { coupon, discount: Math.round(discount) }, 'Coupon is valid'));
});

module.exports = { createCoupon, getAllCoupons, getActiveCoupons, getCouponById, updateCoupon, deleteCoupon, validateCoupon };
