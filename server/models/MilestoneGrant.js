const mongoose = require('mongoose');

const milestoneGrantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Monday (IST) that started this 4-week rewards cycle.
    cycleStart: { type: Date, required: true },
    week: { type: Number, required: true, min: 1, max: 4 },

    rewardType: {
      type: String,
      enum: ['points', 'free_delivery', 'discount', 'choice'],
      required: true,
    },
    pointsAwarded: { type: Number, default: 0 },
    voucher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RewardVoucher',
      default: null,
    },
    status: {
      type: String,
      enum: ['granted', 'claimed', 'choice_pending', 'expired'],
      default: 'granted',
    },
    chosenOption: {
      type: String,
      enum: ['free_dish', 'discount', null],
      default: null,
    },
  },
  { timestamps: true }
);

// A milestone can only be granted once per customer per cycle.
milestoneGrantSchema.index({ user: 1, cycleStart: 1, week: 1 }, { unique: true });

module.exports = mongoose.model('MilestoneGrant', milestoneGrantSchema);
