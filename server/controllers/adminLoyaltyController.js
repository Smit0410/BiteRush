const User = require('../models/User');
const Order = require('../models/Order');
const Donation = require('../models/Donation');
const Referral = require('../models/Referral');
const RewardVoucher = require('../models/RewardVoucher');
const RewardTransaction = require('../models/RewardTransaction');
const MilestoneGrant = require('../models/MilestoneGrant');
const DailyDeal = require('../models/DailyDeal');
const loyaltyService = require('../services/loyaltyService');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

// @desc    Get the live loyalty configuration
// @route   GET /api/admin/loyalty/settings
const getLoyaltySettings = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings({ fresh: true });
  res.json(new ApiResponse(200, settings));
});

// @desc    Update loyalty configuration
// @route   PUT /api/admin/loyalty/settings
const updateLoyaltySettings = asyncHandler(async (req, res) => {
  const numericFields = [
    'minOrderValue',
    'pointsPerHundred',
    'firstOrderBonus',
    'streakCompleteBonus',
    'redeemPointsRequired',
    'redeemValue',
    'voucherValidityDays',
    'referralBonus',
    'referralVoucherValue',
    'donationPoints',
    'birthdayRewardValue',
    'birthdayDishValue',
    'birthdayVoucherDays',
  ];

  const payload = { ...req.body };
  numericFields.forEach((field) => {
    if (payload[field] !== undefined && payload[field] !== '') {
      const value = Number(payload[field]);
      if (!Number.isFinite(value) || value < 0) {
        throw new ApiError(400, `${field} must be a positive number`);
      }
      payload[field] = value;
    }
  });

  if (payload.redeemPointsRequired !== undefined && payload.redeemPointsRequired < 1) {
    throw new ApiError(400, 'Points required for redemption must be at least 1');
  }

  if (Array.isArray(payload.milestones)) {
    const allowed = ['points', 'free_delivery', 'discount', 'choice'];
    const valid = payload.milestones.every((m) => allowed.includes(m.rewardType));
    if (payload.milestones.length !== 4 || !valid) {
      throw new ApiError(400, 'Exactly four milestones with valid reward types are required');
    }
  }

  const settings = await loyaltyService.updateSettings(payload);
  res.json(new ApiResponse(200, settings, 'Loyalty settings updated'));
});

// @desc    Loyalty analytics from live MongoDB data
// @route   GET /api/admin/loyalty/analytics
const getLoyaltyAnalytics = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings({ fresh: true });

  const [
    totalCustomers,
    deliveredOrders,
    pointsAgg,
    vouchers,
    voucherStatusAgg,
    referrals,
    milestoneGrants,
    deals,
    donations,
    donationPointsAgg,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Order.find({ status: 'delivered' })
      .select('customer status payment subtotal discount actualDeliveryTime updatedAt createdAt')
      .lean(),
    RewardTransaction.aggregate([
      {
        $group: {
          _id: null,
          earned: { $sum: { $cond: [{ $gt: ['$points', 0] }, '$points', 0] } },
          redeemed: { $sum: { $cond: [{ $lt: ['$points', 0] }, '$points', 0] } },
          count: { $sum: 1 },
        },
      },
    ]),
    RewardVoucher.countDocuments(),
    RewardVoucher.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Referral.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    MilestoneGrant.find().lean(),
    DailyDeal.find().populate('restaurant', 'name').populate('dish', 'name').lean(),
    Donation.find().select('status quantity unit rewardIssued').lean(),
    RewardTransaction.aggregate([
      { $match: { activityType: 'donation' } },
      { $group: { _id: null, points: { $sum: '$points' }, count: { $sum: 1 } } },
    ]),
  ]);

  // Compute each customer's live streak from their delivered orders.
  const ordersByCustomer = new Map();
  deliveredOrders.forEach((order) => {
    if (!loyaltyService.isQualifyingOrder(order, settings)) return;
    const key = String(order.customer);
    const list = ordersByCustomer.get(key) || [];
    list.push(order);
    ordersByCustomer.set(key, list);
  });

  let activeStreaks = 0;
  let longestStreak = 0;
  let totalStreakWeeks = 0;

  ordersByCustomer.forEach((orders) => {
    const weekMap = new Map();
    orders.forEach((order) => {
      const completedAt = order.actualDeliveryTime || order.updatedAt || order.createdAt;
      weekMap.set(loyaltyService.weekKey(completedAt), true);
    });

    // Mirror the service's streak walk without re-querying.
    const currentWeekStart = loyaltyService.startOfWeekIST(new Date());
    const has = (d) => weekMap.has(loyaltyService.weekKey(d));
    let cursor = has(currentWeekStart)
      ? currentWeekStart
      : has(loyaltyService.addWeeks(currentWeekStart, -1))
      ? loyaltyService.addWeeks(currentWeekStart, -1)
      : null;

    let streak = 0;
    while (cursor && has(cursor)) {
      streak += 1;
      cursor = loyaltyService.addWeeks(cursor, -1);
    }

    if (streak > 0) {
      activeStreaks += 1;
      totalStreakWeeks += streak;
      longestStreak = Math.max(longestStreak, streak);
    }
  });

  const customersCompleting4Weeks = new Set(
    milestoneGrants.filter((g) => g.week === 4).map((g) => String(g.user))
  ).size;

  const completedReferrals = referrals.find((r) => r._id === 'completed')?.count || 0;
  const pendingReferrals = referrals.find((r) => r._id === 'pending')?.count || 0;

  const voucherStatus = voucherStatusAgg.reduce((acc, entry) => {
    acc[entry._id] = entry.count;
    return acc;
  }, {});

  // Rank deals by real orders of that dish since the deal started.
  const dealsWithOrders = await Promise.all(
    deals.map(async (deal) => {
      const orderCount = await Order.countDocuments({
        'items.dish': deal.dish?._id,
        createdAt: { $gte: deal.startDate },
        status: { $ne: 'cancelled' },
      });
      return {
        _id: deal._id,
        title: deal.title,
        restaurant: deal.restaurant?.name || '—',
        dish: deal.dish?.name || '—',
        isActive: deal.isActive,
        orderCount,
        startDate: deal.startDate,
        endDate: deal.endDate,
      };
    })
  );
  dealsWithOrders.sort((a, b) => b.orderCount - a.orderCount);

  const donationStats = {
    total: donations.length,
    completed: donations.filter((d) => d.status === 'completed').length,
    rewarded: donations.filter((d) => d.rewardIssued).length,
    pointsIssued: donationPointsAgg[0]?.points || 0,
    rewardCount: donationPointsAgg[0]?.count || 0,
    mealsShared: donations
      .filter((d) => d.unit === 'plates')
      .reduce((sum, d) => sum + (Number(d.quantity) || 0), 0),
  };

  res.json(
    new ApiResponse(200, {
      settings: {
        minOrderValue: settings.minOrderValue,
        pointsPerHundred: settings.pointsPerHundred,
        loyaltyEnabled: settings.loyaltyEnabled,
      },
      totals: {
        enrolledCustomers: totalCustomers,
        activeWeeklyStreaks: activeStreaks,
        customersCompleting4Weeks,
        totalPointsDistributed: pointsAgg[0]?.earned || 0,
        totalPointsRedeemed: Math.abs(pointsAgg[0]?.redeemed || 0),
        totalTransactions: pointsAgg[0]?.count || 0,
        totalVouchers: vouchers,
        vouchersUsed: voucherStatus.used || 0,
        vouchersAvailable: voucherStatus.available || 0,
        vouchersExpired: voucherStatus.expired || 0,
        totalSuccessfulReferrals: completedReferrals,
        pendingReferrals,
        averageStreak: activeStreaks > 0 ? Number((totalStreakWeeks / activeStreaks).toFixed(1)) : 0,
        longestActiveStreak: longestStreak,
        totalDeals: deals.length,
        activeDeals: deals.filter((d) => d.isActive && new Date(d.endDate) >= new Date()).length,
      },
      popularDeals: dealsWithOrders.slice(0, 5),
      donationStats,
    })
  );
});

// @desc    Customers with streak + points balances
// @route   GET /api/admin/loyalty/customers
const getLoyaltyCustomers = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings({ fresh: true });

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = { role: 'customer' };
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: String(req.query.search).trim(), $options: 'i' } },
      { email: { $regex: String(req.query.search).trim(), $options: 'i' } },
    ];
  }

  const total = await User.countDocuments(filter);
  const customers = await User.find(filter)
    .select('name email phone rewardPoints referralCode referredBy dateOfBirth createdAt')
    .skip(skip)
    .limit(limit)
    .sort({ rewardPoints: -1 });

  const withStats = await Promise.all(
    customers.map(async (customer) => {
      const [streak, voucherCount, orderStats] = await Promise.all([
        loyaltyService.getStreakInfo(customer._id, settings),
        RewardVoucher.countDocuments({ user: customer._id }),
        Order.aggregate([
          { $match: { customer: customer._id, status: 'delivered' } },
          { $group: { _id: null, orders: { $sum: 1 }, spend: { $sum: '$total' } } },
        ]),
      ]);

      return {
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        rewardPoints: customer.rewardPoints,
        referralCode: customer.referralCode,
        hasBirthday: Boolean(customer.dateOfBirth),
        joinedAt: customer.createdAt,
        currentStreak: streak.currentStreak,
        weeksInCycle: streak.weeksInCycle,
        nextReward: streak.nextMilestone?.label || '',
        vouchers: voucherCount,
        totalOrders: orderStats[0]?.orders || 0,
        totalSpend: orderStats[0]?.spend || 0,
      };
    })
  );

  res.json(
    new ApiResponse(200, {
      customers: withStats,
      total,
      page,
      pages: Math.max(Math.ceil(total / limit), 1),
    })
  );
});

// @desc    Reward transaction ledger (all customers)
// @route   GET /api/admin/loyalty/transactions
const getRewardTransactions = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.activityType) filter.activityType = req.query.activityType;
  if (req.query.type) filter.type = req.query.type;

  const total = await RewardTransaction.countDocuments(filter);
  const transactions = await RewardTransaction.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('user', 'name email')
    .populate('order', 'orderNumber');

  res.json(
    new ApiResponse(200, {
      transactions,
      total,
      page,
      pages: Math.max(Math.ceil(total / limit), 1),
    })
  );
});

// @desc    All vouchers issued
// @route   GET /api/admin/loyalty/vouchers
const getRewardVouchers = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings({ fresh: true });
  await RewardVoucher.updateMany(
    { status: 'available', expiryDate: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.source) filter.source = req.query.source;

  const total = await RewardVoucher.countDocuments(filter);
  const vouchers = await RewardVoucher.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('user', 'name email');

  res.json(
    new ApiResponse(200, {
      vouchers,
      total,
      page,
      pages: Math.max(Math.ceil(total / limit), 1),
      minOrderValue: settings.minOrderValue,
    })
  );
});

// @desc    Referral overview
// @route   GET /api/admin/loyalty/referrals
const getReferrals = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings({ fresh: true });

  const referrals = await Referral.find()
    .sort({ createdAt: -1 })
    .limit(200)
    .populate('referrer', 'name email')
    .populate('referee', 'name email');

  const completed = referrals.filter((r) => r.status === 'completed').length;
  const pending = referrals.filter((r) => r.status === 'pending').length;

  res.json(
    new ApiResponse(200, {
      referrals,
      stats: {
        total: referrals.length,
        completed,
        pending,
        expired: referrals.filter((r) => r.status === 'expired').length,
        rewardsPaid: completed * settings.referralVoucherValue,
        pointsPaid: completed * settings.referralBonus,
        enabled: settings.referralEnabled,
      },
    })
  );
});

// @desc    Manually issue points to a customer (audited, idempotent)
// @route   POST /api/admin/loyalty/adjust
const adjustPoints = asyncHandler(async (req, res) => {
  const { userId, points, reason } = req.body;
  const value = Math.round(Number(points));

  if (!userId || !Number.isFinite(value) || value === 0) {
    throw new ApiError(400, 'userId and a non-zero points value are required');
  }

  const user = await User.findById(userId).select('name rewardPoints');
  if (!user) throw new ApiError(404, 'Customer not found');

  if (value < 0 && user.rewardPoints < Math.abs(value)) {
    throw new ApiError(400, 'Customer does not have enough points for this adjustment');
  }

  const reference = `admin:${req.user._id}:${Date.now()}`;
  const transaction = await loyaltyService.awardPoints({
    userId,
    points: value,
    activityType: 'admin',
    reason: reason || 'Manual adjustment by admin',
    reference,
  });

  res.json(new ApiResponse(200, transaction, 'Points adjusted'));
});

module.exports = {
  getLoyaltySettings,
  updateLoyaltySettings,
  getLoyaltyAnalytics,
  getLoyaltyCustomers,
  getRewardTransactions,
  getRewardVouchers,
  getReferrals,
  adjustPoints,
};
