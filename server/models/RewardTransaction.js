const mongoose = require('mongoose');

const rewardTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['earn', 'redeem'],
      required: true,
    },
    // 'order' | 'first_order' | 'streak' | 'streak_complete' | 'referral' |
    // 'donation' | 'redemption' | 'admin' | 'birthday'
    activityType: { type: String, default: 'other', index: true },
    points: {
      type: Number,
      required: true,
    },
    balanceAfter: { type: Number, default: null },
    reason: { type: String, default: '' },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    // Idempotency key: "order:<id>", "first-order:<userId>", "donation:<id>", ...
    // A unique sparse index guarantees one credit per activity.
    reference: {
      type: String,
      unique: true,
      sparse: true,
    },
    donation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation',
      default: null,
    },
    couponGenerated: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Coupon',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('RewardTransaction', rewardTransactionSchema);
