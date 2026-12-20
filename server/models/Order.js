const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  dish: { type: mongoose.Schema.Types.ObjectId, ref: 'Dish' },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  qty: { type: Number, required: true },
  image: { type: String, default: '' },
});

const statusHistorySchema = new mongoose.Schema({
  status: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  note: { type: String, default: '' },
});

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    deliveryPartner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DeliveryPartner',
      default: null,
    },
    items: [orderItemSchema],
    deliveryAddress: {
      line1: String,
      line2: String,
      area: String,
      city: String,
      pincode: String,
      landmark: String,
    },
    payment: {
      method: { type: String, enum: ['cod', 'online'], default: 'cod' },
      status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
      transactionId: { type: String, default: null },
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered', 'cancelled'],
      default: 'pending',
    },
    statusHistory: [statusHistorySchema],
    coupon: {
      code: { type: String, default: null },
      discount: { type: Number, default: 0 },
    },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, default: 30 },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    estimatedDeliveryTime: { type: String, default: '30-45 mins' },
    actualDeliveryTime: { type: Date, default: null },
    cancellationReason: { type: String, default: '' },
    restaurantNotes: { type: String, default: '' },
    deliveryNotes: { type: String, default: '' },
    isRated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Auto-generate order number
orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments();
    this.orderNumber = 'BR' + String(count + 1).padStart(6, '0');
  }
  if (this.isNew) {
    this.statusHistory.push({ status: this.status, note: 'Order placed' });
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
