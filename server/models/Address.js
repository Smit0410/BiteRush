const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    label: {
      type: String,
      enum: ['Home', 'Work', 'Office', 'Other'],
      default: 'Home',
    },
    line1: { type: String, required: true },
    line2: { type: String, default: '' },
    area: { type: String, required: true },
    city: { type: String, default: 'Ahmedabad' },
    pincode: { type: String, required: true },
    landmark: { type: String, default: '' },
    isDefault: { type: Boolean, default: false },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Address', addressSchema);
