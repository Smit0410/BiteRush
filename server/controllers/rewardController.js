const User = require('../models/User');
const RewardTransaction = require('../models/RewardTransaction');
const Coupon = require('../models/Coupon');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

// @desc    Get reward points balance
// @route   GET /api/rewards/balance
// @access  Private
const getRewardBalance = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('rewardPoints');
  const rewardPoints = user ? user.rewardPoints : 0;
  res.json(new ApiResponse(200, { rewardPoints }));
});

// @desc    Get reward transaction history
// @route   GET /api/rewards/history
// @access  Private
const getRewardHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { user: req.user._id };
  const total = await RewardTransaction.countDocuments(filter);
  const history = await RewardTransaction.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('couponGenerated', 'code discountValue expiryDate isActive');

  res.json(
    new ApiResponse(200, {
      history,
      total,
      page,
      pages: Math.ceil(total / limit),
    })
  );
});

// @desc    Redeem rewards
// @route   POST /api/rewards/redeem
// @access  Private
const redeemRewards = asyncHandler(async (req, res) => {
  // Check user points
  const user = await User.findById(req.user._id);
  if (!user || user.rewardPoints < 100) {
    throw new ApiError(400, 'Minimum 100 reward points are required to redeem a discount coupon');
  }

  // Deduct 100 points
  user.rewardPoints -= 100;
  await user.save();

  // Create coupon valid for 30 days
  const timestamp = Date.now();
  const couponCode = `REWARD${timestamp}`;
  const expiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const coupon = await Coupon.create({
    code: couponCode,
    title: 'Reward Coupon ₹30 Off',
    description: 'Redeemed using 100 reward points',
    discountType: 'fixed',
    discountValue: 30,
    minOrderAmount: 99,
    expiryDate,
    isActive: true,
    usageLimit: 1,
    createdBy: req.user._id,
  });

  // Create RewardTransaction record
  await RewardTransaction.create({
    user: req.user._id,
    type: 'redeem',
    points: -100,
    reason: 'Redeemed 100 points for a ₹30 discount coupon',
    couponGenerated: coupon._id,
  });

  res.json(
    new ApiResponse(
      200,
      {
        couponCode,
        coupon,
        remainingPoints: user.rewardPoints,
      },
      'Rewards redeemed successfully! ₹30 coupon generated.'
    )
  );
});

module.exports = {
  getRewardBalance,
  getRewardHistory,
  redeemRewards,
};
