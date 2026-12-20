const Order = require('../models/Order');
const Dish = require('../models/Dish');
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');
const Restaurant = require('../models/Restaurant');
const DeliveryPartner = require('../models/DeliveryPartner');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const sendNotification = require('../utils/sendNotification');
const loyaltyService = require('../services/loyaltyService');

// @desc    Create order from cart
const createOrder = asyncHandler(async (req, res) => {
  const { deliveryAddress, paymentMethod = 'cod', restaurantNotes, deliveryNotes } = req.body;

  const cart = await Cart.findOne({ user: req.user._id }).populate('restaurant');
  if (!cart || cart.items.length === 0) throw new ApiError(400, 'Cart is empty');

  if (!deliveryAddress) throw new ApiError(400, 'Delivery address is required');

  // Cart items save the dish image at add time. Fill empty snapshots from the
  // current dish so new orders always keep the image.
  const items = await Promise.all(
    cart.items.map(async (item) => {
      const plain = item.toObject ? item.toObject() : item;
      if (plain.image) return plain;
      const dish = await Dish.findById(item.dish).select('image');
      return { ...plain, image: dish?.image || '' };
    })
  );

  const order = await Order.create({
    customer: req.user._id,
    restaurant: cart.restaurant._id,
    items,
    deliveryAddress,
    payment: {
      method: paymentMethod,
      status: paymentMethod === 'online' ? 'paid' : 'pending',
      transactionId: paymentMethod === 'online' ? `SIM_${Date.now()}` : null,
    },
    coupon: cart.coupon.code
      ? { code: cart.coupon.code, discount: cart.discount }
      : { code: null, discount: 0 },
    subtotal: cart.subtotal,
    deliveryFee: cart.deliveryFee,
    discount: cart.discount,
    total: cart.total,
    restaurantNotes: restaurantNotes || '',
    deliveryNotes: deliveryNotes || '',
  });

  // Update coupon usage
  if (cart.coupon.code) {
    await Coupon.findOneAndUpdate(
      { code: cart.coupon.code },
      { $inc: { usedCount: 1 }, $push: { usedBy: req.user._id } }
    );
  }

  // Update restaurant total orders
  await Restaurant.findByIdAndUpdate(cart.restaurant._id, { $inc: { totalOrders: 1 } });

  // Clear cart
  cart.items = [];
  cart.restaurant = null;
  cart.coupon = { code: null, discountType: null, discountValue: 0, maxDiscount: null };
  cart.subtotal = 0;
  cart.discount = 0;
  cart.total = 0;
  await cart.save();

  // Notify restaurant owner
  const restaurant = await Restaurant.findById(order.restaurant).populate('owner', '_id');
  if (restaurant?.owner) {
    await sendNotification(restaurant.owner._id, {
      title: 'New Order Received!',
      message: `Order #${order.orderNumber} has been placed. Total: ₹${order.total}`,
      type: 'order',
      data: { orderId: order._id },
    });
  }

  const populated = await Order.findById(order._id)
    .populate('restaurant', 'name logo')
    .populate('customer', 'name phone');

  res.status(201).json(new ApiResponse(201, populated, 'Order placed successfully'));
});

// @desc    Get my orders (customer)
const getMyOrders = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;
  const { status } = req.query;

  const filter = { customer: req.user._id };
  if (status && status !== 'all') filter.status = status;

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('restaurant', 'name logo')
    .populate('deliveryPartner', 'user vehicleType')
    .populate({ path: 'deliveryPartner', populate: { path: 'user', select: 'name phone' } });

  res.json(new ApiResponse(200, { orders, total, page, pages: Math.ceil(total / limit) }));
});

// @desc    Get order by ID
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('restaurant', 'name logo phone address')
    .populate('customer', 'name phone email')
    .populate({ path: 'deliveryPartner', populate: { path: 'user', select: 'name phone' } });

  if (!order) throw new ApiError(404, 'Order not found');

  // Authorization: customer, restaurant owner, delivery partner, or admin
  const isCustomer = order.customer._id.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';
  if (!isCustomer && !isAdmin) {
    // Check if restaurant owner or delivery partner
    const restaurant = await Restaurant.findById(order.restaurant._id);
    const isOwner = restaurant?.owner.toString() === req.user._id.toString();
    if (!isOwner) throw new ApiError(403, 'Not authorized');
  }

  res.json(new ApiResponse(200, order));
});

// @desc    Cancel order
const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  if (order.customer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized');
  }

  const cancellableStatuses = ['pending', 'confirmed'];
  if (!cancellableStatuses.includes(order.status)) {
    throw new ApiError(400, 'Order cannot be cancelled at this stage');
  }

  order.status = 'cancelled';
  order.cancellationReason = req.body.reason || 'Cancelled by customer';
  order.statusHistory.push({ status: 'cancelled', note: order.cancellationReason });
  await order.save();

  res.json(new ApiResponse(200, order, 'Order cancelled'));
});

// @desc    Get all orders (admin)
const getAllOrders = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const { status, restaurant } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (restaurant) filter.restaurant = restaurant;

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('restaurant', 'name')
    .populate('customer', 'name phone');

  res.json(new ApiResponse(200, { orders, total, page, pages: Math.ceil(total / limit) }));
});

// @desc    Get restaurant's orders (restaurant owner)
const getRestaurantOrders = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const { status } = req.query;

  const filter = { restaurant: restaurant._id };
  if (status) filter.status = status;

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('customer', 'name phone')
    .populate({ path: 'deliveryPartner', populate: { path: 'user', select: 'name phone' } });

  res.json(new ApiResponse(200, { orders, total, page, pages: Math.ceil(total / limit) }));
});

// @desc    Update order status (restaurant owner or delivery partner)
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id).populate('restaurant');

  if (!order) throw new ApiError(404, 'Order not found');

  const validTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['preparing', 'cancelled'],
    preparing: ['ready'],
    ready: ['picked_up'],
    picked_up: ['on_the_way'],
    on_the_way: ['delivered'],
  };

  if (validTransitions[order.status] && !validTransitions[order.status].includes(status)) {
    throw new ApiError(400, `Cannot transition from ${order.status} to ${status}`);
  }

  order.status = status;
  order.statusHistory.push({ status, note: note || '' });

  if (status === 'delivered') {
    order.actualDeliveryTime = new Date();
    // Cash collected at the door means the order is settled.
    loyaltyService.applyCodPaymentOnDelivery(order);
    // Update delivery partner earnings
    if (order.deliveryPartner) {
      await DeliveryPartner.findByIdAndUpdate(order.deliveryPartner, {
        $inc: { totalDeliveries: 1, totalEarnings: 40 },
        currentOrder: null,
      });
    }
  }

  // Auto-assign delivery partner when order is ready
  if (status === 'ready' && !order.deliveryPartner) {
    const partner = await DeliveryPartner.findOne({ isOnline: true, isApproved: true, currentOrder: null });
    if (partner) {
      order.deliveryPartner = partner._id;
      partner.currentOrder = order._id;
      await partner.save();

      await sendNotification(partner.user, {
        title: 'New Delivery Assignment',
        message: `You have a new delivery from ${order.restaurant.name}. Order #${order.orderNumber}`,
        type: 'delivery',
        data: { orderId: order._id },
      });
    }
  }

  await order.save();

  // Notify customer
  await sendNotification(order.customer, {
    title: 'Order Update',
    message: `Your order #${order.orderNumber} is now ${status.replace('_', ' ')}`,
    type: 'order',
    data: { orderId: order._id },
  });

  // BiteRush Rewards: points, streaks, milestones and referral payouts.
  // Idempotent — safe if this status is ever set more than once.
  if (status === 'delivered') {
    await loyaltyService.processOrderRewards(order).catch((error) =>
      console.error('Loyalty processing failed:', error.message)
    );
  }

  res.json(new ApiResponse(200, order, 'Order status updated'));
});

module.exports = {
  createOrder, getMyOrders, getOrderById, cancelOrder,
  getAllOrders, getRestaurantOrders, updateOrderStatus,
};
