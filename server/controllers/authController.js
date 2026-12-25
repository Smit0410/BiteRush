const User = require('../models/User');
const DeliveryPartner = require('../models/DeliveryPartner');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const generateToken = require('../utils/generateToken');
const loyaltyService = require('../services/loyaltyService');

const VEHICLE_TYPES = ['bike', 'cycle', 'scooter', 'motorcycle', 'bicycle'];

// Accepts "9876543210", "+91 98765 43210", "098765-43210" and stores a bare
// 10-digit Indian mobile number, which is what the User schema validates.
const normalizePhone = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
};

const normalizeVehicleNumber = (value) => String(value || '').toUpperCase().replace(/\s+/g, ' ').trim();

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { password, role, vehicleType, vehicleNumber } = req.body;
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = normalizePhone(req.body.phone);
  const referralCode = String(req.body.referralCode || req.body.referral || '')
    .trim()
    .toUpperCase();

  // Optional date of birth, used for the birthday surprise reward.
  let dateOfBirth = null;
  if (req.body.dateOfBirth) {
    const parsed = new Date(req.body.dateOfBirth);
    if (Number.isNaN(parsed.getTime())) {
      throw new ApiError(400, 'Please enter a valid date of birth');
    }
    if (parsed > new Date()) {
      throw new ApiError(400, 'Date of birth cannot be in the future');
    }
    dateOfBirth = parsed;
  }

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email and password are required');
  }

  if (String(password).length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters');
  }

  if (phone && !/^[6-9]\d{9}$/.test(phone)) {
    throw new ApiError(400, 'Please enter a valid 10-digit Indian mobile number');
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(400, 'This email is already registered. Please sign in instead.');
  }

  const allowedRoles = ['customer', 'restaurant_owner', 'delivery_partner'];
  const userRole = allowedRoles.includes(role) ? role : 'customer';

  // Validate the fleet details before creating anything, so a delivery partner
  // never ends up with a User account but no DeliveryPartner profile.
  let fleet = null;
  if (userRole === 'delivery_partner') {
    const type = VEHICLE_TYPES.includes(String(vehicleType || '').toLowerCase())
      ? String(vehicleType).toLowerCase()
      : null;
    const plate = normalizeVehicleNumber(vehicleNumber);

    if (!type) throw new ApiError(400, 'Please select a valid vehicle type');
    if (!plate) throw new ApiError(400, 'Vehicle registration number is required');
    if (plate.length < 4 || plate.length > 20) {
      throw new ApiError(400, 'Please enter a valid vehicle registration number');
    }

    fleet = { vehicleType: type, vehicleNumber: plate };
  }

  // A referral code must point at a real customer before the account is created.
  let referrer = null;
  if (referralCode && userRole === 'customer') {
    referrer = await User.findOne({ referralCode, role: 'customer' }).select('_id referralCode');
    if (!referrer) {
      throw new ApiError(400, 'That referral code is not valid');
    }
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: userRole,
    ...(dateOfBirth && { dateOfBirth }),
  });

  // Every customer gets a shareable referral code of their own.
  if (userRole === 'customer') {
    await loyaltyService.ensureReferralCode(user).catch(() => null);
  }

  if (referrer) {
    await loyaltyService
      .attachReferral({ referee: user, code: referralCode })
      .catch((error) => console.error('Referral attach failed:', error.message));
  }

  let deliveryPartner = null;
  if (fleet) {
    try {
      deliveryPartner = await DeliveryPartner.create({ user: user._id, ...fleet });
    } catch (error) {
      // Roll the account back so the rider can retry with a clean slate.
      await User.findByIdAndDelete(user._id).catch(() => {});
      throw new ApiError(400, error.message || 'Could not create the delivery partner profile');
    }
  }

  const token = generateToken(user._id);

  res.status(201).json(
    new ApiResponse(201, {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      rewardPoints: user.rewardPoints,
      referralCode: user.referralCode || null,
      dateOfBirth: user.dateOfBirth || null,
      ...(deliveryPartner && {
        deliveryPartner: {
          _id: deliveryPartner._id,
          vehicleType: deliveryPartner.vehicleType,
          vehicleNumber: deliveryPartner.vehicleNumber,
          isApproved: deliveryPartner.isApproved,
          isOnline: deliveryPartner.isOnline,
        },
      }),
      token,
    }, userRole === 'delivery_partner'
      ? 'Registration successful. Your rider account is awaiting admin approval.'
      : 'Registration successful')
  );
});

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const { password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.isBlocked) {
    throw new ApiError(403, 'Your account has been blocked. Contact support.');
  }

  const isMatch = await user.comparePassword(String(password));
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user._id);

  res.json(
    new ApiResponse(200, {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar,
      rewardPoints: user.rewardPoints,
      referralCode: user.referralCode || null,
      dateOfBirth: user.dateOfBirth || null,
      token,
    }, 'Login successful')
  );
});

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select('-password -resetPasswordToken -resetPasswordExpire')
    .populate('favouriteRestaurants', 'name logo avgRating cuisineType');
  res.json(new ApiResponse(200, user));
});

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, avatar } = req.body;
  const updates = {
    ...(name && { name: String(name).trim() }),
    ...(phone && { phone: normalizePhone(phone) }),
    ...(avatar && { avatar }),
  };

  if (req.body.dateOfBirth !== undefined) {
    const existing = await User.findById(req.user._id).select('dateOfBirth birthdayRewardYear');
    const currentYear = new Date().getFullYear();

    // A birthday can't be edited while this year's voucher is already issued,
    // which stops reward farming by re-entering a new date.
    if (existing.birthdayRewardYear === currentYear) {
      throw new ApiError(400, 'Your birthday reward for this year has already been issued');
    }

    if (!req.body.dateOfBirth) {
      updates.dateOfBirth = null;
    } else {
      const parsed = new Date(req.body.dateOfBirth);
      if (Number.isNaN(parsed.getTime())) {
        throw new ApiError(400, 'Please enter a valid date of birth');
      }
      if (parsed > new Date()) {
        throw new ApiError(400, 'Date of birth cannot be in the future');
      }
      updates.dateOfBirth = parsed;
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json(new ApiResponse(200, user, 'Profile updated successfully'));
});

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Current and new password are required');
  }

  if (String(newPassword).length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters');
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(currentPassword);

  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  res.json(new ApiResponse(200, null, 'Password changed successfully'));
});

module.exports = { register, login, getMe, updateProfile, changePassword };
