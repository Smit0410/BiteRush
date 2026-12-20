const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    foodName: {
      type: String,
      required: [true, 'Food name is required'],
      trim: true,
    },
    description: { type: String, default: '' },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    unit: {
      type: String,
      enum: ['plates', 'kg', 'packets', 'litres'],
      default: 'plates',
    },
    foodType: {
      type: String,
      enum: ['veg', 'non-veg', 'both'],
      default: 'veg',
    },
    pickupAddress: {
      line1: { type: String, required: true },
      area: { type: String, required: true },
      city: { type: String, default: 'Ahmedabad' },
      pincode: { type: String, default: '' },
    },
    availableFrom: { type: Date, required: true },
    availableTill: { type: Date, required: true },
    contactName: { type: String, required: true },
    contactPhone: { type: String, required: true },
    images: [{ type: String }],
    status: {
      type: String,
      enum: ['pending', 'available', 'claimed', 'completed', 'expired'],
      default: 'pending',
    },
    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    claimedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    rewardIssued: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Donation', donationSchema);
