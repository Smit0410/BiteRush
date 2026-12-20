const User = require('../models/User');
const Coupon = require('../models/Coupon');
const Referral = require('../models/Referral');
const RewardVoucher = require('../models/RewardVoucher');
const RewardTransaction = require('../models/RewardTransaction');
const MilestoneGrant = require('../models/MilestoneGrant');
const loyaltyService = require('../services/loyaltyService');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const sendNotification = require('../utils/sendNotification');

const publicSettings = (settings) => ({
  programName: settings.programName,
  tagline: settings.tagline,
  loyaltyEnabled: settings.loyaltyEnabled,
  minOrderValue: settings.minOrderValue,
  pointsPerHundred: settings.pointsPerHundred,
  firstOrderBonus: settings.firstOrderBonus,
  streakCompleteBonus: settings.streakCompleteBonus,
  redeemPointsRequired: settings.redeemPointsRequired,
  redeemValue: settings.redeemValue,
  voucherValidityDays: settings.voucherValidityDays,
  milestones: settings.milestones,
  referralEnabled: settings.referralEnabled,
  referralBonus: settings.referralBonus,
  referralVoucherValue: settings.referralVoucherValue,
  donationRewardsEnabled: settings.donationRewardsEnabled,
  donationPoints: settings.donationPoints,
  birthdayEnabled: settings.birthdayEnabled,
  birthdayRewardType: settings.birthdayRewardType,
  birthdayRewardValue: settings.birthdayRewardValue,
  birthdayDishValue: settings.birthdayDishValue,
  birthdayVoucherDays: settings.birthdayVoucherDays,
});

// @desc    Full rewards dashboard for the signed-in customer
// @route   GET /api/rewards/dashboard
const getRewardDashboard = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings();

  // Referral code must exist for every customer.
  const referralCode = await loyaltyService.ensureReferralCode(req.user);

  const [streak, wallet, voucherBuckets, referral, donationImpact] = await Promise.all([
    loyaltyService.getStreakInfo(req.user._id, settings),
    loyaltyService.getWalletSummary(req.user._id),
    loyaltyService.getVoucherBuckets(req.user._id),
    loyaltyService.getReferralStats(req.user._id),
    loyaltyService.getDonationImpact(req.user._id),
  ]);

  const birthdayVoucher = await loyaltyService.ensureBirthdayVoucher(req.user, settings).catch(() => null);

  res.json(
    new ApiResponse(200, {
      settings: publicSettings(settings),
      referralCode,
      streak,
      wallet,
      vouchers: voucherBuckets,
      referral,
      donationImpact,
      birthday: {
        dateOfBirth: req.user.dateOfBirth,
        voucher: birthdayVoucher,
        enabled: settings.birthdayEnabled,
      },
    })
  );
});

// @desc    Weekly streak detail
// @route   GET /api/rewards/streak
const getStreak = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings();
  const streak = await loyaltyService.getStreakInfo(req.user._id, settings);
  res.json(new ApiResponse(200, streak));
});

// @desc    Monthly milestones for the current rewards cycle
// @route   GET /api/rewards/milestones
const getMilestones = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings();
  const streak = await loyaltyService.getStreakInfo(req.user._id, settings);

  const grants = await MilestoneGrant.find({
    user: req.user._id,
    cycleStart: streak.cycleStart,
  }).lean();

  const milestones = (settings.milestones || []).map((milestone) => {
    const grant = grants.find((g) => g.week === milestone.week);
    return {
      ...milestone,
      unlocked: streak.weeksInCycle >= milestone.week,
      claimed: grant?.status === 'claimed',
      status: grant?.status || (streak.weeksInCycle >= milestone.week ? 'granted' : 'locked'),
      voucherId: grant?.voucher || null,
      chosenOption: grant?.chosenOption || null,
    };
  });

  res.json(
    new ApiResponse(200, {
      cycleStart: streak.cycleStart,
      weeksInCycle: streak.weeksInCycle,
      currentStreak: streak.currentStreak,
      milestones,
    })
  );
});

// @desc    Claim an unlocked milestone. Week 4 requires choosing one option.
// @route   POST /api/rewards/milestones/:week/claim
const claimMilestone = asyncHandler(async (req, res) => {
  const week = Number(req.params.week);
  if (![1, 2, 3, 4].includes(week)) {
    throw new ApiError(400, 'Milestone week must be between 1 and 4');
  }

  const settings = await loyaltyService.getSettings();
  const streak = await loyaltyService.getStreakInfo(req.user._id, settings);

  if (streak.weeksInCycle < week) {
    throw new ApiError(400, 'This milestone has not been unlocked yet');
  }

  const config = loyaltyService.milestoneRewardFor(settings, week);
  let grant = await loyaltyService.grantMilestone(
    req.user._id,
    streak.cycleStart,
    week,
    settings
  );

  if (!grant) throw new ApiError(400, 'Milestone reward is not configured');

  if (config.rewardType === 'choice') {
    const choice = String(req.body.choice || '').trim();
    if (!['free_dish', 'discount'].includes(choice)) {
      throw new ApiError(400, 'Choose either the free dish or the discount voucher');
    }

    if (grant.status === 'claimed' && grant.chosenOption && grant.chosenOption !== choice) {
      throw new ApiError(400, 'You have already claimed this milestone reward');
    }

    const voucher = grant.voucher ? await RewardVoucher.findById(grant.voucher) : null;
    if (voucher) {
      const isFreeDish = choice === 'free_dish';
      voucher.voucherType = isFreeDish ? 'free_dish' : 'discount';
      voucher.value = isFreeDish ? config.freeDishValue : config.value;
      voucher.title = isFreeDish
        ? `Free Dish Voucher — ₹${config.freeDishValue}`
        : `₹${config.value} Discount Voucher`;
      voucher.description = isFreeDish
        ? 'Your free dish reward from the 4-week streak milestone.'
        : 'Your ₹150 discount voucher from the 4-week streak milestone.';
      voucher.status = 'available';
      voucher.chosenOption = choice;
      voucher.choiceOptions = undefined;
      voucher.markModified('choiceOptions');
      await voucher.save();

      if (voucher.coupon) {
        await Coupon.updateOne(
          { _id: voucher.coupon },
          {
            title: voucher.title,
            description: voucher.description,
            discountValue: Math.max(1, voucher.value),
            minOrderAmount: Math.max(0, voucher.value),
          }
        );
      }
    }

    grant.chosenOption = choice;
    grant.status = 'claimed';
    await grant.save();
  } else if (grant.status !== 'claimed') {
    grant.status = 'claimed';
    await grant.save();
  }

  const voucher = grant.voucher ? await RewardVoucher.findById(grant.voucher).lean() : null;

  res.json(
    new ApiResponse(
      200,
      { grant, voucher, streak },
      config.rewardType === 'points'
        ? `${config.points} points have been added to your wallet`
        : 'Reward claimed successfully'
    )
  );
});

// @desc    Points wallet + ledger
// @route   GET /api/rewards/wallet
const getWallet = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings();
  const wallet = await loyaltyService.getWalletSummary(req.user._id);
  res.json(
    new ApiResponse(200, {
      ...wallet,
      redeemPointsRequired: settings.redeemPointsRequired,
      redeemValue: settings.redeemValue,
    })
  );
});

// @desc    Vouchers grouped by available / used / expired
// @route   GET /api/rewards/vouchers
const getVouchers = asyncHandler(async (req, res) => {
  const buckets = await loyaltyService.getVoucherBuckets(req.user._id);
  res.json(new ApiResponse(200, buckets));
});

// @desc    Redeem points for a discount voucher
// @route   POST /api/rewards/redeem
const redeemRewards = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings();
  const required = settings.redeemPointsRequired;

  // Atomic balance check + debit: a customer can never overspend points.
  const user = await User.findOneAndUpdate(
    { _id: req.user._id, rewardPoints: { $gte: required } },
    { $inc: { rewardPoints: -required } },
    { new: true }
  ).select('rewardPoints');

  if (!user) {
    throw new ApiError(400, `You need at least ${required} BiteRush points to redeem`);
  }

  const { voucher } = await loyaltyService.issueVoucher({
    userId: req.user._id,
    source: 'points',
    sourceKey: `redeem:${Date.now()}`,
    title: `₹${settings.redeemValue} Points Reward Voucher`,
    description: `Redeemed with ${required} BiteRush points.`,
    voucherType: 'discount',
    value: settings.redeemValue,
    expiryDays: settings.voucherValidityDays,
  });

  await RewardTransaction.create({
    user: req.user._id,
    type: 'redeem',
    activityType: 'redemption',
    points: -required,
    balanceAfter: user.rewardPoints,
    reason: `Redeemed ${required} points for a ₹${settings.redeemValue} voucher`,
    couponGenerated: voucher?.coupon || null,
    reference: `redeem-txn:${voucher?._id || Date.now()}`,
  });

  res.json(
    new ApiResponse(
      200,
      {
        couponCode: voucher?.code,
        voucher,
        remainingPoints: user.rewardPoints,
      },
      `Redeemed! Use code ${voucher?.code} at checkout.`
    )
  );
});

// @desc    Points balance (kept for older clients)
// @route   GET /api/rewards/balance
const getRewardBalance = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('rewardPoints');
  res.json(new ApiResponse(200, { rewardPoints: user ? user.rewardPoints : 0 }));
});

// @desc    Points transaction history (kept for older clients)
// @route   GET /api/rewards/history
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

// @desc    Referral program data
// @route   GET /api/rewards/referral
const getReferral = asyncHandler(async (req, res) => {
  const referral = await loyaltyService.getReferralStats(req.user._id);
  const vouchers = await RewardVoucher.find({
    user: req.user._id,
    source: 'referral',
  })
    .sort({ createdAt: -1 })
    .lean();

  res.json(new ApiResponse(200, { ...referral, vouchers }));
});

// @desc    Validate a referral code (used by the register form)
// @route   GET /api/rewards/referral/validate?code=
const validateReferralCode = asyncHandler(async (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  if (!code) throw new ApiError(400, 'Referral code is required');

  const referrer = await User.findOne({ referralCode: code, role: 'customer' }).select('name');
  if (!referrer) throw new ApiError(404, 'Referral code not found');

  res.json(
    new ApiResponse(200, {
      valid: true,
      referrerName: referrer.name?.split(' ')[0] || 'A BiteRush customer',
    })
  );
});

// @desc    Donation impact for the customer
// @route   GET /api/rewards/donation-impact
const getDonationImpact = asyncHandler(async (req, res) => {
  const impact = await loyaltyService.getDonationImpact(req.user._id);
  res.json(new ApiResponse(200, impact));
});

// @desc    Birthday reward state
// @route   GET /api/rewards/birthday
const getBirthday = asyncHandler(async (req, res) => {
  const settings = await loyaltyService.getSettings();
  const voucher = await loyaltyService.ensureBirthdayVoucher(req.user, settings).catch(() => null);

  res.json(
    new ApiResponse(200, {
      enabled: settings.birthdayEnabled,
      dateOfBirth: req.user.dateOfBirth,
      rewardType: settings.birthdayRewardType,
      rewardValue:
        settings.birthdayRewardType === 'discount'
          ? settings.birthdayRewardValue
          : settings.birthdayDishValue,
      voucher,
    })
  );
});

// @desc    Attach a referral code to the signed-in account (one time only)
// @route   POST /api/rewards/referral/apply
const applyReferralCode = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('referredBy role referralCode');

  if (user.role !== 'customer') {
    throw new ApiError(403, 'Only customer accounts can use referral codes');
  }
  if (user.referredBy) {
    throw new ApiError(400, 'Your account already has a referral source');
  }

  const existing = await Referral.findOne({ referee: user._id });
  if (existing) throw new ApiError(400, 'Your account already has a referral source');

  const referral = await loyaltyService.attachReferral({
    referee: user,
    code: req.body.code,
  });

  if (!referral) throw new ApiError(400, 'Referral program is currently unavailable');

  await sendNotification(referral.referrer, {
    title: 'New Referral Joined',
    message: 'Someone joined BiteRush with your referral code. You will be rewarded after their first order.',
    type: 'reward',
    data: { referralId: String(referral._id) },
  });

  res.json(new ApiResponse(200, referral, 'Referral linked to your account'));
});

module.exports = {
  getRewardDashboard,
  getStreak,
  getMilestones,
  claimMilestone,
  getWallet,
  getVouchers,
  redeemRewards,
  getRewardBalance,
  getRewardHistory,
  getReferral,
  validateReferralCode,
  getDonationImpact,
  getBirthday,
  applyReferralCode,
};
