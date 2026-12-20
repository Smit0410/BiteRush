const jwt = require('jsonwebtoken');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');

// Resolve the user from a Bearer token, if one was supplied. Never throws.
const resolveUser = async (req) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer')) return null;

  const token = header.split(' ')[1];
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (!user || user.isBlocked) return null;
    return user;
  } catch (error) {
    return null;
  }
};

// Protect routes - verify JWT
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new ApiError(401, 'Not authorized, no token'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return next(new ApiError(401, 'User not found'));
    }

    if (user.isBlocked) {
      return next(new ApiError(403, 'Your account has been blocked. Please contact support.'));
    }

    req.user = user;
    next();
  } catch (error) {
    return next(new ApiError(401, 'Not authorized, token failed'));
  }
});

// Attach req.user when a valid token is present, otherwise continue as a guest.
// Public routes use this so admins/owners can see pending or unavailable records
// without exposing them to anonymous shoppers.
const optionalAuth = asyncHandler(async (req, res, next) => {
  const user = await resolveUser(req);
  if (user) req.user = user;
  next();
});

// Restrict to specific roles
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    next();
  };
};

module.exports = { protect, optionalAuth, restrictTo };
