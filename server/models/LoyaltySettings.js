const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema(
  {
    week: { type: Number, required: true, min: 1, max: 4 },
    // 'points' | 'free_delivery' | 'discount' | 'choice'
    rewardType: {
      type: String,
      enum: ['points', 'free_delivery', 'discount', 'choice'],
      required: true,
    },
    label: { type: String, default: '' },
    points: { type: Number, default: 0, min: 0 },
    value: { type: Number, default: 0, min: 0 },
    freeDishValue: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const loyaltySettingsSchema = new mongoose.Schema(
  {
    // Single settings document for the whole platform.
    key: { type: String, unique: true, default: 'default' },

    loyaltyEnabled: { type: Boolean, default: true },
    programName: { type: String, default: 'BiteRush Rewards' },
    tagline: { type: String, default: 'Order. Earn. Enjoy. Repeat.' },

    // Streak + order qualification
    minOrderValue: { type: Number, default: 199, min: 0 },
    weekStartsOn: { type: String, default: 'monday' },

    // Points
    pointsPerHundred: { type: Number, default: 5, min: 0 },
    firstOrderBonus: { type: Number, default: 20, min: 0 },
    streakCompleteBonus: { type: Number, default: 50, min: 0 },

    // Redemption
    redeemPointsRequired: { type: Number, default: 100, min: 1 },
    redeemValue: { type: Number, default: 30, min: 1 },

    // Voucher validity
    voucherValidityDays: { type: Number, default: 30, min: 1 },

    // Milestones
    milestones: { type: [milestoneSchema], default: undefined },

    // Referrals
    referralEnabled: { type: Boolean, default: true },
    referralBonus: { type: Number, default: 50, min: 0 },
    referralVoucherValue: { type: Number, default: 50, min: 0 },

    // Donations
    donationRewardsEnabled: { type: Boolean, default: true },
    donationPoints: { type: Number, default: 10, min: 0 },

    // Birthday
    birthdayEnabled: { type: Boolean, default: true },
    birthdayRewardType: {
      type: String,
      enum: ['free_dish', 'discount'],
      default: 'discount',
    },
    birthdayRewardValue: { type: Number, default: 100, min: 0 },
    birthdayDishValue: { type: Number, default: 150, min: 0 },
    birthdayVoucherDays: { type: Number, default: 15, min: 1 },
  },
  { timestamps: true }
);

loyaltySettingsSchema.statics.DEFAULT_MILESTONES = [
  { week: 1, rewardType: 'points', label: '10 BiteRush Points', points: 10, value: 0, freeDishValue: 0 },
  { week: 2, rewardType: 'free_delivery', label: 'Free Delivery Voucher', points: 0, value: 30, freeDishValue: 0 },
  { week: 3, rewardType: 'discount', label: '₹75 Discount Voucher', points: 0, value: 75, freeDishValue: 0 },
  { week: 4, rewardType: 'choice', label: 'Free Dish or ₹150 Off', points: 0, value: 150, freeDishValue: 150 },
];

loyaltySettingsSchema.pre('validate', function (next) {
  if (!this.milestones || this.milestones.length === 0) {
    this.milestones = this.constructor.DEFAULT_MILESTONES;
  }
  next();
});

module.exports = mongoose.model('LoyaltySettings', loyaltySettingsSchema);
