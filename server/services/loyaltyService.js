const crypto = require('crypto');
const mongoose = require('mongoose');

const User = require('../models/User');
const Order = require('../models/Order');
const Coupon = require('../models/Coupon');
const Donation = require('../models/Donation');
const Referral = require('../models/Referral');
const RewardVoucher = require('../models/RewardVoucher');
const RewardTransaction = require('../models/RewardTransaction');
const MilestoneGrant = require('../models/MilestoneGrant');
const LoyaltySettings = require('../models/LoyaltySettings');
const sendNotification = require('../utils/sendNotification');
const ApiError = require('../utils/ApiError');

// ---------------------------------------------------------------------------
// Calendar weeks: Monday 00:00 → Sunday 23:59:59, Indian Standard Time.
// Every streak / milestone calculation in the app goes through these helpers so
// the definition can never drift between modules.
// ---------------------------------------------------------------------------
const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

const startOfWeekIST = (date = new Date()) => {
  const ist = new Date(new Date(date).getTime() + IST_OFFSET_MS);
  const dayOfWeek = ist.getUTCDay(); // 0 = Sunday
  const daysSinceMonday = (dayOfWeek + 6) % 7;
  ist.setUTCDate(ist.getUTCDate() - daysSinceMonday);
  ist.setUTCHours(0, 0, 0, 0);
  return new Date(ist.getTime() - IST_OFFSET_MS);
};

const endOfWeekIST = (date = new Date()) => new Date(startOfWeekIST(date).getTime() + WEEK_MS - 1);

const addWeeks = (date, weeks) => new Date(new Date(date).getTime() + weeks * WEEK_MS);

const weekKey = (date) => startOfWeekIST(date).toISOString().slice(0, 10);

// Formats a date as it reads in IST. Do not re-normalise to the week start
// here — callers also use it for the *end* of a week range.
const formatWeekLabel = (date) =>
  new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
let settingsCache = null;
let settingsCacheAt = 0;
const SETTINGS_TTL_MS = 30 * 1000;

const getSettings = async ({ fresh = false } = {}) => {
  if (!fresh && settingsCache && Date.now() - settingsCacheAt < SETTINGS_TTL_MS) {
    return settingsCache;
  }

  let settings = await LoyaltySettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await LoyaltySettings.create({ key: 'default' });
  }
  settingsCache = settings;
  settingsCacheAt = Date.now();
  return settings;
};

const invalidateSettingsCache = () => {
  settingsCache = null;
  settingsCacheAt = 0;
};

const updateSettings = async (payload) => {
  const settings = await getSettings({ fresh: true });
  const editable = [
    'loyaltyEnabled',
    'programName',
    'tagline',
    'minOrderValue',
    'pointsPerHundred',
    'firstOrderBonus',
    'streakCompleteBonus',
    'redeemPointsRequired',
    'redeemValue',
    'voucherValidityDays',
    'referralEnabled',
    'referralBonus',
    'referralVoucherValue',
    'donationRewardsEnabled',
    'donationPoints',
    'birthdayEnabled',
    'birthdayRewardType',
    'birthdayRewardValue',
    'birthdayDishValue',
    'birthdayVoucherDays',
  ];

  editable.forEach((field) => {
    if (payload[field] !== undefined && payload[field] !== null && payload[field] !== '') {
      settings[field] = payload[field];
    }
  });

  if (Array.isArray(payload.milestones) && payload.milestones.length === 4) {
    settings.milestones = payload.milestones.map((m, index) => ({
      week: index + 1,
      rewardType: m.rewardType,
      label: m.label || '',
      points: Number(m.points) || 0,
      value: Number(m.value) || 0,
      freeDishValue: Number(m.freeDishValue) || 0,
    }));
  }

  await settings.save();
  invalidateSettingsCache();
  return settings;
};

// ---------------------------------------------------------------------------
// Order qualification
// ---------------------------------------------------------------------------
const eligibleAmount = (order) =>
  Math.max(0, Number(order?.subtotal || 0) - Number(order?.discount || 0));

// Cash-on-delivery is settled at the doorstep, so a delivered COD order is paid.
const isOrderPaid = (order) =>
  order?.payment?.status === 'paid' ||
  (order?.payment?.method === 'cod' && order?.status === 'delivered');

const isQualifyingOrder = (order, settings) =>
  order?.status === 'delivered' &&
  isOrderPaid(order) &&
  eligibleAmount(order) >= Number(settings.minOrderValue || 0);

// Mutates the order so a delivered COD order records its payment.
const applyCodPaymentOnDelivery = (order) => {
  if (!order) return order;
  if (order.status === 'delivered' && order.payment?.method === 'cod' && order.payment?.status === 'pending') {
    order.payment.status = 'paid';
    if (!order.payment.transactionId) {
      order.payment.transactionId = `COD_${order._id}`;
    }
  }
  return order;
};

// ---------------------------------------------------------------------------
// Referral codes
// ---------------------------------------------------------------------------
const generateReferralCode = async (name = '') => {
  const base = String(name)
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6) || 'FRIEND';

  // Try a few deterministic-ish combinations before falling back to random.
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const suffix = crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()
      .slice(0, 4);
    const code = `BITERUSH-${base}${suffix}`;
    const exists = await User.exists({ referralCode: code });
    if (!exists) return code;
  }

  return `BITERUSH-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
};

const ensureReferralCode = async (userOrId) => {
  const user = userOrId?.referralCode !== undefined ? userOrId : await User.findById(userOrId);
  if (!user) return null;
  if (user.referralCode) return user.referralCode;

  const code = await generateReferralCode(user.name);
  await User.updateOne({ _id: user._id, referralCode: { $in: [null, undefined] } }, { referralCode: code });
  const refreshed = await User.findById(user._id).select('referralCode');
  return refreshed?.referralCode || code;
};

// ---------------------------------------------------------------------------
// Points ledger — every credit is guarded by a unique reference key, so the
// same order / donation / milestone can never be credited twice even if the
// triggering event fires multiple times.
// ---------------------------------------------------------------------------
const awardPoints = async ({
  userId,
  points,
  activityType = 'other',
  reason = '',
  order = null,
  donation = null,
  reference,
}) => {
  const value = Math.round(Number(points) || 0);
  if (!value || !userId) return null;

  if (reference) {
    const already = await RewardTransaction.exists({ reference });
    if (already) return null;
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { rewardPoints: value } },
    { new: true }
  ).select('rewardPoints');
  if (!user) return null;

  try {
    const transaction = await RewardTransaction.create({
      user: userId,
      type: value > 0 ? 'earn' : 'redeem',
      activityType,
      points: value,
      balanceAfter: user.rewardPoints,
      reason,
      order,
      donation,
      reference,
    });

    if (value > 0) {
      await sendNotification(userId, {
        title: 'BiteRush Points Added',
        message: `${value} points credited — ${reason}`,
        type: 'reward',
        data: { points: value, activityType, transactionId: String(transaction._id) },
      });
    }

    return transaction;
  } catch (error) {
    // Unique-index collision means another event already credited this action.
    if (error.code === 11000) {
      await User.findByIdAndUpdate(userId, { $inc: { rewardPoints: -value } });
      return null;
    }
    await User.findByIdAndUpdate(userId, { $inc: { rewardPoints: -value } });
    throw error;
  }
};

// ---------------------------------------------------------------------------
// Streaks
// ---------------------------------------------------------------------------
const buildWeekSet = (orders, settings) => {
  const map = new Map();
  orders.forEach((order) => {
    if (!isQualifyingOrder(order, settings)) return;
    const completedAt = order.actualDeliveryTime || order.updatedAt || order.createdAt;
    const key = weekKey(completedAt);
    const entry = map.get(key) || { key, orders: 0, value: 0, lastAt: null };
    entry.orders += 1;
    entry.value += eligibleAmount(order);
    if (!entry.lastAt || new Date(completedAt) > new Date(entry.lastAt)) {
      entry.lastAt = completedAt;
    }
    map.set(key, entry);
  });
  return map;
};

const computeStreak = (weekMap, now = new Date()) => {
  const currentWeekStart = startOfWeekIST(now);
  const currentKey = weekKey(currentWeekStart);
  const previousKey = weekKey(addWeeks(currentWeekStart, -1));

  let cursor = null;
  if (weekMap.has(currentKey)) cursor = currentWeekStart;
  else if (weekMap.has(previousKey)) cursor = addWeeks(currentWeekStart, -1);

  let streak = 0;
  while (cursor && weekMap.has(weekKey(cursor))) {
    streak += 1;
    cursor = addWeeks(cursor, -1);
  }

  // Longest run across all recorded weeks.
  let longest = 0;
  const sorted = [...weekMap.keys()].sort();
  let run = 0;
  let prev = null;
  sorted.forEach((key) => {
    const date = new Date(`${key}T00:00:00.000Z`);
    if (prev && Math.round((date - prev) / WEEK_MS) === 1) run += 1;
    else run = 1;
    longest = Math.max(longest, run);
    prev = date;
  });

  return {
    streak,
    longest,
    currentWeekKey: currentKey,
    previousWeekKey: previousKey,
    lastCountedWeek: null,
    thisWeekQualified: weekMap.has(currentKey),
  };
};

const getStreakInfo = async (userId, settingsArg = null) => {
  const settings = settingsArg || (await getSettings());
  const orders = await Order.find({ customer: userId, status: 'delivered' })
    .select('subtotal discount status payment actualDeliveryTime updatedAt createdAt orderNumber')
    .lean();

  const weekMap = buildWeekSet(orders, settings);
  const base = computeStreak(weekMap, new Date());

  const { streak } = base;
  const cycleIndex = streak > 0 ? Math.floor((streak - 1) / 4) : 0;
  const weeksInCycle = streak > 0 ? streak - cycleIndex * 4 : 0;
  // The most recent week that actually counted toward the streak.
  const nowWeek = startOfWeekIST(new Date());
  const anchorWeek = base.thisWeekQualified ? nowWeek : addWeeks(nowWeek, -1);
  const cycleStart = streak > 0 ? addWeeks(anchorWeek, -(weeksInCycle - 1)) : nowWeek;

  const milestones = (settings.milestones || []).slice().sort((a, b) => a.week - b.week);
  const nextWeek = weeksInCycle >= 4 ? 1 : weeksInCycle + 1;
  const nextMilestone = milestones.find((m) => m.week === nextWeek) || milestones[0] || null;

  const cycleWeeks = [1, 2, 3, 4].map((week) => {
    const start = addWeeks(cycleStart, week - 1);
    return {
      week,
      startDate: start,
      endDate: endOfWeekIST(start),
      label: `Week ${week}`,
      dateRange: `${formatWeekLabel(start)} – ${formatWeekLabel(endOfWeekIST(start))}`,
      completed: week <= weeksInCycle,
      isCurrent: week === weeksInCycle + 1 && weeksInCycle < 4,
      reward: milestones.find((m) => m.week === week)?.label || '',
    };
  });

  // Timeline of the last 8 real calendar weeks.
  const recentWeeks = [];
  for (let offset = 7; offset >= 0; offset -= 1) {
    const start = addWeeks(startOfWeekIST(new Date()), -offset);
    const key = weekKey(start);
    const entry = weekMap.get(key);
    recentWeeks.push({
      key,
      startDate: start,
      label: formatWeekLabel(start),
      completed: Boolean(entry),
      isCurrent: offset === 0,
      orders: entry?.orders || 0,
    });
  }

  const lastQualifyingOrder = orders
    .filter((order) => isQualifyingOrder(order, settings))
    .sort(
      (a, b) =>
        new Date(b.actualDeliveryTime || b.updatedAt || b.createdAt) -
        new Date(a.actualDeliveryTime || a.updatedAt || a.createdAt)
    )[0];

  const grants = await MilestoneGrant.find({
    user: userId,
    cycleStart,
  }).lean();

  return {
    currentStreak: streak,
    longestStreak: base.longest,
    cycleNumber: cycleIndex + 1,
    weeksInCycle,
    cycleStart,
    cycleWeeks,
    recentWeeks,
    milestones,
    nextMilestone,
    weeksToNextReward: weeksInCycle >= 4 ? 1 : Math.max(nextWeek - weeksInCycle, 1),
    thisWeek: {
      key: base.currentWeekKey,
      startDate: startOfWeekIST(new Date()),
      endDate: endOfWeekIST(new Date()),
      qualified: base.thisWeekQualified,
      qualifyingOrders: weekMap.get(base.currentWeekKey)?.orders || 0,
    },
    lastQualifyingOrderDate: lastQualifyingOrder
      ? lastQualifyingOrder.actualDeliveryTime ||
        lastQualifyingOrder.updatedAt ||
        lastQualifyingOrder.createdAt
      : null,
    grants,
    minOrderValue: settings.minOrderValue,
    cycleComplete: weeksInCycle >= 4,
  };
};

// ---------------------------------------------------------------------------
// Vouchers
// ---------------------------------------------------------------------------
const newVoucherCode = () => `BRW${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

const issueVoucher = async ({
  userId,
  source,
  sourceKey,
  title,
  description = '',
  voucherType = 'discount',
  value = 0,
  expiryDays = 30,
  cycleStart = null,
  milestoneWeek = null,
  restaurant = null,
  dishName = '',
  choiceOptions,
  minOrderAmount = 0,
}) => {
  const existing = await RewardVoucher.findOne({ user: userId, source, sourceKey });
  if (existing) return { voucher: existing, created: false };

  const expiryDate = new Date(Date.now() + Math.max(1, Number(expiryDays) || 30) * DAY_MS);
  const code = newVoucherCode();

  let coupon = null;
  try {
    coupon = await Coupon.create({
      code,
      title,
      description: description || `${title} — BiteRush Rewards`,
      discountType: 'fixed',
      discountValue: Math.max(1, Number(value) || 0),
      minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
      expiryDate,
      isActive: true,
      usageLimit: 1,
      ...(restaurant ? { applicableRestaurants: [restaurant] } : {}),
    });
  } catch (error) {
    // A code collision is astronomically unlikely; surface anything else.
    if (error.code !== 11000) throw error;
  }

  try {
    const voucher = await RewardVoucher.create({
      user: userId,
      code,
      source,
      sourceKey,
      title,
      description,
      voucherType,
      value: Math.max(0, Number(value) || 0),
      expiryDate,
      coupon: coupon?._id || null,
      cycleStart,
      milestoneWeek,
      restaurant,
      dishName,
      choiceOptions: choiceOptions && choiceOptions.length ? choiceOptions : undefined,
    });

    await sendNotification(userId, {
      title: 'New Reward Voucher Unlocked',
      message: `${title} is now in your BiteRush wallet. Use code ${voucher.code} before ${expiryDate.toLocaleDateString('en-IN')}.`,
      type: 'reward',
      data: { voucherId: String(voucher._id), code: voucher.code },
    });

    return { voucher, created: true };
  } catch (error) {
    if (error.code === 11000) {
      const voucher = await RewardVoucher.findOne({ user: userId, source, sourceKey });
      return { voucher, created: false };
    }
    throw error;
  }
};

const expireStaleVouchers = async (userId) => {
  await RewardVoucher.updateMany(
    { user: userId, status: 'available', expiryDate: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );
};

const getVoucherBuckets = async (userId) => {
  await expireStaleVouchers(userId);
  const vouchers = await RewardVoucher.find({ user: userId })
    .sort({ createdAt: -1 })
    .populate('restaurant', 'name logo')
    .lean();

  const now = new Date();
  return {
    available: vouchers.filter(
      (v) => (v.status === 'available' || v.status === 'choice_pending') && new Date(v.expiryDate) > now
    ),
    used: vouchers.filter((v) => v.status === 'used'),
    expired: vouchers.filter(
      (v) => v.status === 'expired' || (v.status === 'available' && new Date(v.expiryDate) <= now)
    ),
    all: vouchers,
  };
};

const markVoucherUsed = async (code, userId) => {
  const voucher = await RewardVoucher.findOne({ code: String(code || '').toUpperCase(), user: userId });
  if (!voucher || voucher.status === 'used') return null;
  voucher.status = 'used';
  voucher.usedAt = new Date();
  await voucher.save();
  return voucher;
};

// ---------------------------------------------------------------------------
// Milestones
// ---------------------------------------------------------------------------
const milestoneRewardFor = (settings, week) =>
  (settings.milestones || []).find((m) => m.week === Number(week)) ||
  (settings.milestones || [])[Number(week) - 1];

const milestoneSourceKey = (cycleStart, week) => `${weekKey(cycleStart)}:week:${week}`;

const grantMilestone = async (userId, cycleStart, week, settings) => {
  const config = milestoneRewardFor(settings, week);
  if (!config) return null;

  let grant = await MilestoneGrant.findOne({ user: userId, cycleStart, week });
  if (grant) return grant;

  try {
    grant = await MilestoneGrant.create({
      user: userId,
      cycleStart,
      week,
      rewardType: config.rewardType,
      status: config.rewardType === 'choice' ? 'choice_pending' : 'granted',
    });
  } catch (error) {
    if (error.code === 11000) {
      return MilestoneGrant.findOne({ user: userId, cycleStart, week });
    }
    throw error;
  }

  if (config.rewardType === 'points') {
    const transaction = await awardPoints({
      userId,
      points: config.points || 0,
      activityType: 'streak',
      reason: `Week ${week} streak reward — ${config.label || `${config.points} points`}`,
      reference: `milestone:${weekKey(cycleStart)}:${week}`,
    });
    grant.pointsAwarded = transaction ? config.points || 0 : 0;
    grant.status = 'granted';
    await grant.save();
  } else if (config.rewardType === 'choice') {
    const voucher = await issueVoucher({
      userId,
      source: 'milestone',
      sourceKey: milestoneSourceKey(cycleStart, week),
      title: '4-Week Milestone — Pick Your Reward',
      description: `Choose a free dish voucher worth ₹${config.freeDishValue || 0} or a ₹${config.value || 0} discount voucher.`,
      voucherType: 'discount',
      value: config.value || 0,
      expiryDays: settings.voucherValidityDays,
      cycleStart,
      milestoneWeek: week,
      choiceOptions: ['free_dish', 'discount'],
    });

    grant.voucher = voucher.voucher?._id || null;
    await grant.save();

    await sendNotification(userId, {
      title: '4-Week Streak Complete',
      message: 'You unlocked your biggest milestone. Choose a free dish or a ₹150 discount voucher.',
      type: 'reward',
      data: { grantId: String(grant._id), voucherId: String(voucher.voucher?._id || '') },
    });
  } else {
    const isFreeDelivery = config.rewardType === 'free_delivery';
    const voucher = await issueVoucher({
      userId,
      source: 'milestone',
      sourceKey: milestoneSourceKey(cycleStart, week),
      title: isFreeDelivery ? 'Free Delivery Voucher' : `${config.label || `₹${config.value} Voucher`}`,
      description: isFreeDelivery
        ? 'Delivery fee waived on your next qualifying order.'
        : `Flat ₹${config.value} off on your next order.`,
      voucherType: isFreeDelivery ? 'free_delivery' : 'discount',
      value: config.value || 0,
      expiryDays: settings.voucherValidityDays,
      cycleStart,
      milestoneWeek: week,
    });

    grant.voucher = voucher.voucher?._id || null;
    await grant.save();
  }

  // Completing week 4 also pays the cycle bonus.
  if (Number(week) === 4 && settings.streakCompleteBonus > 0) {
    await awardPoints({
      userId,
      points: settings.streakCompleteBonus,
      activityType: 'streak_complete',
      reason: '4-week streak completed',
      reference: `streak-complete:${weekKey(cycleStart)}`,
    });
  }

  return grant;
};

const grantMilestonesForStreak = async (userId, streakInfo, settings) => {
  const granted = [];
  const weeks = Math.min(streakInfo.weeksInCycle || 0, 4);
  for (let week = 1; week <= weeks; week += 1) {
    granted.push(await grantMilestone(userId, streakInfo.cycleStart, week, settings));
  }
  return granted.filter(Boolean);
};

// ---------------------------------------------------------------------------
// Referrals
// ---------------------------------------------------------------------------
const attachReferral = async ({ referee, code }) => {
  const settings = await getSettings();
  if (!settings.referralEnabled) return null;

  const trimmed = String(code || '').trim().toUpperCase();
  if (!trimmed) return null;

  const referrer = await User.findOne({ referralCode: trimmed });
  if (!referrer) {
    throw new ApiError(400, 'That referral code is not valid');
  }
  if (String(referrer._id) === String(referee._id)) {
    throw new ApiError(400, 'You cannot refer yourself');
  }
  if (!referrer.referralCode) return null;

  const existing = await Referral.findOne({ referee: referee._id });
  if (existing) return existing;

  await User.updateOne(
    { _id: referee._id, referredBy: null },
    { referredBy: referrer._id }
  );

  try {
    return await Referral.create({
      referrer: referrer._id,
      referee: referee._id,
      code: trimmed,
      status: 'pending',
    });
  } catch (error) {
    if (error.code === 11000) return Referral.findOne({ referee: referee._id });
    throw error;
  }
};

const completeReferralIfEligible = async (order) => {
  if (!order?.customer) return null;
  const settings = await getSettings();
  if (!settings.referralEnabled) return null;

  const referral = await Referral.findOne({ referee: order.customer, status: 'pending' });
  if (!referral) return null;

  // The referral only pays out on the referee's first delivered, paid,
  // qualifying order.
  const qualifyingCount = await Order.countDocuments({
    customer: order.customer,
    status: 'delivered',
    _id: { $ne: order._id },
  });
  if (qualifyingCount > 0) {
    referral.status = 'expired';
    await referral.save();
    return null;
  }

  referral.status = 'completed';
  referral.completedAt = new Date();
  referral.qualifyingOrder = order._id;
  referral.rewardsIssuedAt = new Date();
  await referral.save();

  await User.updateOne({ _id: order.customer }, { referralRewarded: true });

  const value = settings.referralVoucherValue;
  const days = settings.voucherValidityDays;

  await issueVoucher({
    userId: referral.referrer,
    source: 'referral',
    sourceKey: `referral:${referral._id}:referrer`,
    title: `Referral Reward — ₹${value}`,
    description: 'Your friend completed their first BiteRush order. Enjoy ₹50 off.',
    voucherType: 'discount',
    value,
    expiryDays: days,
  });

  await issueVoucher({
    userId: referral.referee,
    source: 'referral',
    sourceKey: `referral:${referral._id}:referee`,
    title: `Welcome Referral Reward — ₹${value}`,
    description: 'Welcome to BiteRush! Here is ₹50 off your next order.',
    voucherType: 'discount',
    value,
    expiryDays: days,
  });

  if (settings.referralBonus > 0) {
    await awardPoints({
      userId: referral.referrer,
      points: settings.referralBonus,
      activityType: 'referral',
      reason: 'Successful referral — friend completed first order',
      order: order._id,
      reference: `referral:${referral._id}`,
    });
  }

  await sendNotification(referral.referrer, {
    title: 'Referral Successful',
    message: 'Your invited friend completed their first order. Your reward is in your wallet.',
    type: 'reward',
    data: { referralId: String(referral._id) },
  });

  return referral;
};

const getReferralStats = async (userId) => {
  const settings = await getSettings();
  const referrals = await Referral.find({ referrer: userId })
    .sort({ createdAt: -1 })
    .populate('referee', 'name createdAt')
    .lean();

  const completed = referrals.filter((r) => r.status === 'completed');
  const pending = referrals.filter((r) => r.status === 'pending');

  const totalEarned = completed.length * (settings.referralBonus + settings.referralVoucherValue);

  return {
    code: await ensureReferralCode(userId),
    enabled: settings.referralEnabled,
    totalReferrals: referrals.length,
    completedReferrals: completed.length,
    pendingReferrals: pending.length,
    rewardPerReferral: settings.referralVoucherValue,
    bonusPoints: settings.referralBonus,
    totalEarned,
    history: referrals.map((r) => ({
      _id: r._id,
      name: r.referee?.name || 'Invited friend',
      status: r.status,
      joinedAt: r.createdAt,
      completedAt: r.completedAt,
      reward: r.status === 'completed' ? settings.referralVoucherValue : 0,
    })),
  };
};

// ---------------------------------------------------------------------------
// Birthdays
// ---------------------------------------------------------------------------
const ensureBirthdayVoucher = async (user, settingsArg = null) => {
  const settings = settingsArg || (await getSettings());
  if (!settings.birthdayEnabled) return null;

  const fresh = await User.findById(user._id || user).select('dateOfBirth birthdayRewardYear name');
  if (!fresh?.dateOfBirth) return null;

  const now = new Date();
  const istNow = new Date(now.getTime() + IST_OFFSET_MS);
  const dob = new Date(fresh.dateOfBirth.getTime() + IST_OFFSET_MS);

  if (istNow.getUTCMonth() !== dob.getUTCMonth()) return null;

  const year = istNow.getUTCFullYear();
  if (fresh.birthdayRewardYear === year) {
    return RewardVoucher.findOne({ user: fresh._id, source: 'birthday', sourceKey: String(year) });
  }

  const isDiscount = settings.birthdayRewardType === 'discount';
  const { voucher, created } = await issueVoucher({
    userId: fresh._id,
    source: 'birthday',
    sourceKey: String(year),
    title: isDiscount ? `Happy Birthday — ₹${settings.birthdayRewardValue} Off` : 'Happy Birthday — Free Dessert',
    description: isDiscount
      ? `A ₹${settings.birthdayRewardValue} birthday treat from BiteRush. Valid this month.`
      : `A free dessert voucher worth ₹${settings.birthdayDishValue} from BiteRush.`,
    voucherType: isDiscount ? 'discount' : 'free_dish',
    value: isDiscount ? settings.birthdayRewardValue : settings.birthdayDishValue,
    expiryDays: settings.birthdayVoucherDays,
  });

  if (created) {
    await User.updateOne({ _id: fresh._id }, { birthdayRewardYear: year });
    await sendNotification(fresh._id, {
      title: 'Birthday Surprise!',
      message: `Happy birthday, ${fresh.name?.split(' ')[0] || 'foodie'}! Your birthday reward is waiting in your BiteRush wallet.`,
      type: 'reward',
      data: { voucherId: String(voucher._id) },
    });
  }

  return voucher;
};

// ---------------------------------------------------------------------------
// Donations
// ---------------------------------------------------------------------------
const processDonationReward = async (donation) => {
  const settings = await getSettings();
  if (!settings.donationRewardsEnabled || !settings.donationPoints) return null;
  if (donation.status !== 'completed') return null;

  return awardPoints({
    userId: donation.donor,
    points: settings.donationPoints,
    activityType: 'donation',
    reason: `Food donation completed: ${donation.foodName}`,
    donation: donation._id,
    reference: `donation:${donation._id}`,
  });
};

const getDonationImpact = async (userId) => {
  const donationFilter = userId ? { donor: userId } : {};
  const donations = await Donation.find(donationFilter)
    .select('foodName quantity unit status createdAt completedAt')
    .sort({ createdAt: -1 })
    .lean();

  // Only meals that actually reached someone count as contributed; an
  // unclaimed listing has not fed anyone yet.
  const deliveredStatuses = ['claimed', 'completed'];
  const mealsFromDonations = donations
    .filter((d) => deliveredStatuses.includes(d.status))
    .reduce((sum, d) => sum + (d.unit === 'plates' ? Number(d.quantity) || 0 : 0), 0);

  const [communityTotal, communityCompleted, communityMeals] = await Promise.all([
    Donation.countDocuments(),
    Donation.countDocuments({ status: 'completed' }),
    Donation.aggregate([
      { $match: { unit: 'plates', status: { $in: ['claimed', 'completed'] } } },
      { $group: { _id: null, meals: { $sum: '$quantity' } } },
    ]),
  ]);

  const completed = donations.filter((d) => d.status === 'completed');

  return {
    totalDonations: donations.length,
    mealsContributed: mealsFromDonations,
    completed: completed.length,
    claimed: donations.filter((d) => d.status === 'claimed').length,
    available: donations.filter((d) => d.status === 'available').length,
    completedMeals: completed.reduce(
      (sum, d) => sum + (d.unit === 'plates' ? Number(d.quantity) || 0 : 0),
      0
    ),
    history: donations.slice(0, 10).map((d) => ({
      _id: d._id,
      foodName: d.foodName,
      quantity: d.quantity,
      unit: d.unit,
      status: d.status,
      createdAt: d.createdAt,
      completedAt: d.completedAt,
    })),
    community: {
      totalDonations: communityTotal,
      completedDonations: communityCompleted,
      mealsShared: communityMeals[0]?.meals || 0,
    },
  };
};

// ---------------------------------------------------------------------------
// Wallet
// ---------------------------------------------------------------------------
const getWalletSummary = async (userId) => {
  const [user, transactions, earned, redeemed] = await Promise.all([
    User.findById(userId).select('rewardPoints referralCode dateOfBirth'),
    RewardTransaction.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('order', 'orderNumber total status createdAt')
      .lean(),
    RewardTransaction.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(String(userId)), points: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: '$points' } } },
    ]),
    RewardTransaction.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(String(userId)), points: { $lt: 0 } } },
      { $group: { _id: null, total: { $sum: '$points' } } },
    ]),
  ]);

  const balance = user?.rewardPoints || 0;
  const ledgerEarned = Math.abs(earned[0]?.total || 0);
  const totalRedeemed = Math.abs(redeemed[0]?.total || 0);

  return {
    balance,
    // Balances created before the ledger existed (seeded points) are folded into
    // "earned" so the wallet never shows a total lower than the live balance.
    totalEarned: Math.max(ledgerEarned, balance + totalRedeemed),
    totalRedeemed,
    transactions: transactions.map((t) => ({
      _id: t._id,
      type: t.type,
      activityType: t.activityType,
      points: t.points,
      balanceAfter: t.balanceAfter,
      reason: t.reason,
      createdAt: t.createdAt,
      order: t.order
        ? { _id: t.order._id, orderNumber: t.order.orderNumber, total: t.order.total }
        : null,
    })),
  };
};

// ---------------------------------------------------------------------------
// Order completion — the single entry point for every order-driven reward.
// Safe to call repeatedly: every write is guarded by a unique reference.
// ---------------------------------------------------------------------------
const processOrderRewards = async (order) => {
  const settings = await getSettings();
  if (!settings.loyaltyEnabled || !order) {
    return { processed: false };
  }

  const fresh = await Order.findById(order._id || order).lean();
  if (!fresh) return { processed: false };

  if (!isQualifyingOrder(fresh, settings)) {
    return { processed: false, reason: 'not_qualifying' };
  }

  const userId = fresh.customer;
  const amount = eligibleAmount(fresh);

  // Base earning: 5 points per ₹100 of eligible spend.
  const basePoints = Math.floor(amount / 100) * Number(settings.pointsPerHundred || 0);
  if (basePoints > 0) {
    await awardPoints({
      userId,
      points: basePoints,
      activityType: 'order',
      reason: `Order #${fresh.orderNumber} — ₹${amount} eligible spend`,
      order: fresh._id,
      reference: `order:${fresh._id}`,
    });
  }

  // First completed order bonus.
  const completedOrders = await Order.countDocuments({
    customer: userId,
    status: 'delivered',
  });
  if (completedOrders <= 1 && settings.firstOrderBonus > 0) {
    await awardPoints({
      userId,
      points: settings.firstOrderBonus,
      activityType: 'first_order',
      reason: 'Bonus for your first completed BiteRush order',
      order: fresh._id,
      reference: `first-order:${userId}`,
    });
  }

  // Streak + milestone rewards.
  const streakInfo = await getStreakInfo(userId, settings);
  const grants = await grantMilestonesForStreak(userId, streakInfo, settings);

  // Referral payout.
  const referral = await completeReferralIfEligible(fresh);

  return {
    processed: true,
    pointsAwarded: basePoints,
    streak: streakInfo.currentStreak,
    milestones: grants.map((g) => ({ week: g.week, status: g.status })),
    referralCompleted: Boolean(referral),
  };
};

module.exports = {
  // dates
  IST_OFFSET_MS,
  startOfWeekIST,
  endOfWeekIST,
  addWeeks,
  weekKey,
  formatWeekLabel,
  // settings
  getSettings,
  updateSettings,
  invalidateSettingsCache,
  // orders
  eligibleAmount,
  isOrderPaid,
  isQualifyingOrder,
  applyCodPaymentOnDelivery,
  processOrderRewards,
  // points
  awardPoints,
  getWalletSummary,
  // streaks
  getStreakInfo,
  // vouchers
  issueVoucher,
  getVoucherBuckets,
  expireStaleVouchers,
  markVoucherUsed,
  // milestones
  grantMilestone,
  grantMilestonesForStreak,
  milestoneRewardFor,
  // referrals
  ensureReferralCode,
  generateReferralCode,
  attachReferral,
  completeReferralIfEligible,
  getReferralStats,
  // birthdays
  ensureBirthdayVoucher,
  // donations
  processDonationReward,
  getDonationImpact,
};
