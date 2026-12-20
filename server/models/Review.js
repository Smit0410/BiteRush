const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
    },
    restaurantRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    restaurantComment: { type: String, default: '' },
    deliveryRating: { type: Number, min: 1, max: 5, default: null },
    deliveryComment: { type: String, default: '' },
    images: [{ type: String }],
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent duplicate reviews per user per restaurant
reviewSchema.index({ user: 1, restaurant: 1 }, { unique: true });

module.exports = mongoose.model('Review', reviewSchema);
