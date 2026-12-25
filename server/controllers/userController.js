const mongoose = require('mongoose');
const User = require('../models/User');
const Address = require('../models/Address');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

// Never send password hashes or reset tokens in admin/self responses.
const SAFE_USER_FIELDS = '-password -resetPasswordToken -resetPasswordExpire';

// @desc    Get all users (admin)
const getAllUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const { role, search } = req.query;

  const filter = {};
  if (role) filter.role = role;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const total = await User.countDocuments(filter);
  const users = await User.find(filter).select(SAFE_USER_FIELDS).skip(skip).limit(limit).sort({ createdAt: -1 });

  res.json(new ApiResponse(200, { users, total, page, pages: Math.ceil(total / limit) }));
});

// @desc    Get user by ID
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select(SAFE_USER_FIELDS)
    .populate('favouriteRestaurants', 'name logo');
  if (!user) throw new ApiError(404, 'User not found');
  res.json(new ApiResponse(200, user));
});

// @desc    Update user (admin or self)
const updateUser = asyncHandler(async (req, res) => {
  const { name, phone, email } = req.body;
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { name, phone, email },
    { new: true, runValidators: true }
  ).select(SAFE_USER_FIELDS);
  if (!user) throw new ApiError(404, 'User not found');
  res.json(new ApiResponse(200, user, 'User updated'));
});

// @desc    Delete user
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  res.json(new ApiResponse(200, null, 'User deleted'));
});

// @desc    Block user
const blockUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isBlocked: true }, { new: true }).select(
    SAFE_USER_FIELDS
  );
  if (!user) throw new ApiError(404, 'User not found');
  res.json(new ApiResponse(200, user, 'User blocked'));
});

// @desc    Unblock user
const unblockUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isBlocked: false }, { new: true }).select(
    SAFE_USER_FIELDS
  );
  if (!user) throw new ApiError(404, 'User not found');
  res.json(new ApiResponse(200, user, 'User unblocked'));
});

// @desc    Get my addresses
const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id });
  res.json(new ApiResponse(200, addresses));
});

// @desc    Add address
const addAddress = asyncHandler(async (req, res) => {
  const { label, line1, line2, area, city, pincode, landmark, isDefault } = req.body;

  if (isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }

  const address = await Address.create({
    user: req.user._id,
    label, line1, line2, area, city, pincode, landmark, isDefault,
  });

  res.status(201).json(new ApiResponse(201, address, 'Address added'));
});

// @desc    Update address
const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) throw new ApiError(404, 'Address not found');

  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }

  // Only address fields can be edited; the owner of the address never changes.
  const editable = ['label', 'line1', 'line2', 'area', 'city', 'pincode', 'landmark', 'isDefault', 'coordinates'];
  const updates = {};
  editable.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });
  Object.assign(address, updates);
  await address.save();

  res.json(new ApiResponse(200, address, 'Address updated'));
});

// @desc    Delete address
const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!address) throw new ApiError(404, 'Address not found');
  res.json(new ApiResponse(200, null, 'Address deleted'));
});

// @desc    Add favourite restaurant
const addFavourite = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.restaurantId)) {
    throw new ApiError(400, 'Invalid restaurant id');
  }
  const restaurant = await Restaurant.findById(req.params.restaurantId).select('_id');
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  const user = await User.findById(req.user._id);
  if (!user.favouriteRestaurants.some((id) => String(id) === String(restaurant._id))) {
    user.favouriteRestaurants.push(restaurant._id);
    await user.save();
  }
  res.json(new ApiResponse(200, null, 'Added to favourites'));
});

// @desc    Remove favourite restaurant
const removeFavourite = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    $pull: { favouriteRestaurants: req.params.restaurantId },
  });
  res.json(new ApiResponse(200, null, 'Removed from favourites'));
});

// @desc    Get favourites
const getFavourites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    'favouriteRestaurants',
    'name logo avgRating cuisineType address deliveryTime isActive'
  );
  res.json(new ApiResponse(200, user.favouriteRestaurants));
});

module.exports = {
  getAllUsers, getUserById, updateUser, deleteUser, blockUser, unblockUser,
  getAddresses, addAddress, updateAddress, deleteAddress,
  addFavourite, removeFavourite, getFavourites,
};
