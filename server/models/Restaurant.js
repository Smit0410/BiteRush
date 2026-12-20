const mongoose = require('mongoose');
const slugify = require('slugify');

const restaurantSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
    },
    description: {
      type: String,
      default: '',
    },
    cuisineType: [{ type: String }],
    address: {
      line1: { type: String, required: [true, 'Street address is required'] },
      line2: { type: String, default: '' },
      area: { type: String, required: [true, 'Area is required'] },
      city: { type: String, default: 'Ahmedabad' },
      pincode: { type: String },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number },
      },
    },
    phone: { type: String },
    email: { type: String },
    logo: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    isApproved: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    rejectionReason: { type: String, default: '' },
    avgRating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    minOrder: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 30 },
    deliveryTime: { type: String, default: '30-45 mins' },
    openingHours: {
      open: { type: String, default: '10:00' },
      close: { type: String, default: '22:00' },
      days: [{ type: String }],
    },
    tags: [{ type: String }],
    totalOrders: { type: Number, default: 0 },
  },
  { timestamps: true }
);

restaurantSchema.pre('save', function (next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = slugify(this.name, { lower: true, strict: true }) + '-' + Date.now();
  }
  next();
});

module.exports = mongoose.model('Restaurant', restaurantSchema);
