const mongoose = require('mongoose');

const dailyDealSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Deal title is required'], trim: true },
    description: { type: String, default: '' },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    dish: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dish',
      required: true,
      index: true,
    },
    originalPrice: { type: Number, required: true, min: 0 },
    dealPrice: { type: Number, required: true, min: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

dailyDealSchema.virtual('discountPercent').get(function () {
  if (!this.originalPrice || this.originalPrice <= 0) return 0;
  return Math.round(((this.originalPrice - this.dealPrice) / this.originalPrice) * 100);
});

dailyDealSchema.set('toJSON', { virtuals: true });
dailyDealSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('DailyDeal', dailyDealSchema);
