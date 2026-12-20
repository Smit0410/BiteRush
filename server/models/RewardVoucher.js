const mongoose = require('mongoose');

const rewardVoucherSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    // Where the voucher came from.
    source: {
      type: String,
      enum: ['milestone', 'referral', 'birthday', 'points', 'admin'],
      required: true,
    },
    // Idempotency key within a source, e.g. "2026-01-05:week:2" or "referral:<id>".
    sourceKey: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },

    voucherType: {
      type: String,
      enum: ['discount', 'free_delivery', 'free_dish'],
      default: 'discount',
    },
    value: { type: Number, default: 0, min: 0 },

    status: {
      type: String,
      enum: ['available', 'used', 'expired', 'choice_pending'],
      default: 'available',
      index: true,
    },
    expiryDate: { type: Date, required: true },
    usedAt: { type: Date, default: null },

    // The real Coupon that can be typed in at checkout.
    coupon: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Coupon',
      default: null,
    },

    // Context for milestone vouchers.
    cycleStart: { type: Date, default: null },
    milestoneWeek: { type: Number, default: null },

    // Context for dish-aware vouchers.
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null,
    },
    dishName: { type: String, default: '' },
    choiceOptions: {
      type: [{ type: String, enum: ['free_dish', 'discount'] }],
      default: undefined,
    },
    chosenOption: {
      type: String,
      enum: ['free_dish', 'discount', null],
      default: null,
    },
  },
  { timestamps: true }
);

rewardVoucherSchema.index({ user: 1, source: 1, sourceKey: 1 }, { unique: true });
rewardVoucherSchema.index({ user: 1, status: 1, expiryDate: 1 });

module.exports = mongoose.model('RewardVoucher', rewardVoucherSchema);
