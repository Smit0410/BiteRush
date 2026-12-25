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

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'picked_up',
  'on_the_way',
  'delivered',
  'cancelled',
];
const ACTIVE_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'on_the_way'];

// The single order lifecycle used by every dashboard.
const VALID_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['picked_up'],
  picked_up: ['on_the_way'],
  on_the_way: ['delivered'],
  delivered: [],
  cancelled: [],
};

// Restaurant owners accept/reject, prepare and mark an order ready.
const OWNER_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready'],
};

// Delivery partners pick up, start the trip and deliver an assigned order.
const PARTNER_TRANSITIONS = {
  ready: ['picked_up'],
  picked_up: ['on_the_way'],
  on_the_way: ['delivered'],
};

const EMPTY_COUPON = { code: null, discountType: null, discountValue: 0, maxDiscount: null };

const parsePageLimit = (query, defaultLimit, maxLimit) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaultLimit, 1), maxLimit);
  return { page, limit, skip: (page - 1) * limit };
};

const cleanAddress = (value) => {
  if (!value || typeof value !== 'object') return null;
  const address = {
    line1: String(value.line1 || '').trim(),
    line2: String(value.line2 || '').trim(),
    area: String(value.area || '').trim(),
    city: String(value.city || 'Ahmedabad').trim() || 'Ahmedabad',
    pincode: String(value.pincode || '').trim(),
    landmark: String(value.landmark || '').trim(),
  };
  if (!address.line1 || !address.area) {
    throw new ApiError(400, 'Delivery address must include a street address and area');
  }
  return address;
};

const computeCouponDiscount = (coupon, subtotal) => {
  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = (subtotal * Number(coupon.discountValue || 0)) / 100;
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  } else {
    discount = Number(coupon.discountValue || 0);
  }
  return Math.max(0, Math.min(Math.round(discount), subtotal));
};

// @desc    Create order from cart
const createOrder = asyncHandler(async (req, res) => {
  const { deliveryAddress, restaurantNotes, deliveryNotes } = req.body;
  const paymentMethod = req.body.paymentMethod === 'online' ? 'online' : 'cod';

  const address = cleanAddress(deliveryAddress);

  const cart = await Cart.findOne({ user: req.user._id }).populate('restaurant');
  if (!cart || cart.items.length === 0) throw new ApiError(400, 'Cart is empty');
  if (!cart.restaurant) throw new ApiError(400, 'Cart has no restaurant');

  const restaurant = await Restaurant.findById(cart.restaurant._id);
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');
  if (!restaurant.isActive || !restaurant.isApproved) {
    throw new ApiError(400, 'Restaurant is not accepting orders');
  }

  // Server-side re-validation of every cart line against the live dish data.
  // Client-sent totals are never trusted.
  const dishIds = cart.items.map((item) => item.dish).filter(Boolean);
  const dishes = await Dish.find({ _id: { $in: dishIds } });
  const dishById = new Map(dishes.map((dish) => [String(dish._id), dish]));

  const items = [];
  let subtotal = 0;

  for (const cartItem of cart.items) {
    const dish = dishById.get(String(cartItem.dish));
    if (!dish) throw new ApiError(400, 'An item in your cart is no longer available');
    if (!dish.isAvailable) throw new ApiError(400, `${dish.name} is currently unavailable`);
    if (String(dish.restaurant) !== String(restaurant._id)) {
      throw new ApiError(400, 'Your cart contains an item from another restaurant');
    }

    const qty = Number(cartItem.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new ApiError(400, `Invalid quantity for ${dish.name}`);
    }

    const price = Number(dish.discountedPrice || dish.price);
    if (!Number.isFinite(price) || price < 0) {
      throw new ApiError(400, `Invalid price for ${dish.name}`);
    }

    subtotal += price * qty;
    items.push({
      dish: dish._id,
      name: dish.name,
      price,
      qty,
      image: dish.image || cartItem.image || '',
    });
  }

  // Enforce the restaurant's minimum order on the server-computed subtotal.
  const minOrder = Math.max(0, Number(restaurant.minOrder) || 0);
  if (minOrder > 0 && subtotal < minOrder) {
    const remaining = Math.ceil(minOrder - subtotal);
    throw new ApiError(
      400,
      `Minimum order for ${restaurant.name} is ₹${minOrder}. Add ₹${remaining} more to check out.`
    );
  }

  const deliveryFee = Math.max(0, Number(restaurant.deliveryFee ?? cart.deliveryFee ?? 30) || 0);

  // Re-validate the applied coupon before charging the customer.
  let coupon = { code: null, discount: 0 };
  if (cart.coupon && cart.coupon.code) {
    const couponDoc = await Coupon.findOne({ code: String(cart.coupon.code).toUpperCase() });
    if (!couponDoc || !couponDoc.isActive) {
      throw new ApiError(400, 'The applied coupon is no longer valid. Remove it and try again.');
    }
    if (new Date() > couponDoc.expiryDate) {
      throw new ApiError(400, 'The applied coupon has expired. Remove it and try again.');
    }
    if (subtotal < couponDoc.minOrderAmount) {
      throw new ApiError(400, `Minimum order amount for this coupon is ₹${couponDoc.minOrderAmount}`);
    }
    if (couponDoc.usageLimit && couponDoc.usedCount >= couponDoc.usageLimit) {
      throw new ApiError(400, 'This coupon has reached its usage limit');
    }
    if ((couponDoc.usedBy || []).some((id) => String(id) === String(req.user._id))) {
      throw new ApiError(400, 'You have already used this coupon');
    }
    if (
      couponDoc.applicableRestaurants?.length &&
      !couponDoc.applicableRestaurants.some((id) => String(id) === String(restaurant._id))
    ) {
      throw new ApiError(400, 'This coupon is not valid for this restaurant');
    }
    coupon = { code: couponDoc.code, discount: computeCouponDiscount(couponDoc, subtotal) };
  }

  const discount = coupon.discount;
  const total = Math.max(0, subtotal + deliveryFee - discount);

  // Atomically claim (clear) the cart so two concurrent submit requests can
  // never create two orders from the same cart.
  const cartSnapshot = {
    items: cart.items,
    restaurant: cart.restaurant._id,
    coupon: cart.coupon,
    subtotal: cart.subtotal,
    discount: cart.discount,
    deliveryFee: cart.deliveryFee,
    total: cart.total,
  };

  const claimed = await Cart.findOneAndUpdate(
    { _id: cart._id, user: req.user._id, 'items.0': { $exists: true } },
    {
      $set: {
        items: [],
        restaurant: null,
        coupon: EMPTY_COUPON,
        subtotal: 0,
        discount: 0,
        total: 0,
      },
    },
    { new: false }
  );

  if (!claimed) {
    throw new ApiError(409, 'This order is already being placed. Please check My Orders.');
  }

  let order;
  try {
    order = await Order.create({
      customer: req.user._id,
      restaurant: restaurant._id,
      items,
      deliveryAddress: address,
      payment: {
        method: paymentMethod,
        status: paymentMethod === 'online' ? 'paid' : 'pending',
        transactionId: paymentMethod === 'online' ? `SIM_${Date.now()}` : null,
      },
      coupon,
      subtotal,
      deliveryFee,
      discount,
      total,
      restaurantNotes: String(restaurantNotes || '').slice(0, 500),
      deliveryNotes: String(deliveryNotes || '').slice(0, 500),
    });
  } catch (error) {
    // Put the cart back so the customer can retry.
    await Cart.findByIdAndUpdate(cart._id, {
      $set: {
        items: cartSnapshot.items,
        restaurant: cartSnapshot.restaurant,
        coupon: cartSnapshot.coupon || EMPTY_COUPON,
        subtotal: cartSnapshot.subtotal || 0,
        discount: cartSnapshot.discount || 0,
        deliveryFee: cartSnapshot.deliveryFee || 30,
        total: cartSnapshot.total || 0,
      },
    }).catch(() => null);
    throw error;
  }

  // Update coupon usage
  if (coupon.code) {
    await Coupon.findOneAndUpdate(
      { code: coupon.code },
      { $inc: { usedCount: 1 }, $push: { usedBy: req.user._id } }
    );
  }

  // Update restaurant total orders
  await Restaurant.findByIdAndUpdate(restaurant._id, { $inc: { totalOrders: 1 } });

  // Notify restaurant owner
  if (restaurant.owner) {
    await sendNotification(restaurant.owner, {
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
  const { page, limit, skip } = parsePageLimit(req.query, 10, 50);
  const { status } = req.query;

  const filter = { customer: req.user._id };
  if (status === 'active') {
    filter.status = { $in: ACTIVE_STATUSES };
  } else if (status === 'completed') {
    filter.status = 'delivered';
  } else if (status && status !== 'all' && ORDER_STATUSES.includes(status)) {
    filter.status = status;
  }

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('restaurant', 'name logo')
    .populate({ path: 'deliveryPartner', populate: { path: 'user', select: 'name phone' } });

  res.json(new ApiResponse(200, { orders, total, page, pages: Math.max(Math.ceil(total / limit), 1) }));
});

// @desc    Get order by ID
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('restaurant', 'name logo phone address owner')
    .populate('customer', 'name phone email')
    .populate({ path: 'deliveryPartner', populate: { path: 'user', select: 'name phone' } });

  if (!order) throw new ApiError(404, 'Order not found');

  const userId = String(req.user._id);
  const isCustomer = String(order.customer?._id || order.customer || '') === userId;
  const isAdmin = req.user.role === 'admin';

  let isOwner = false;
  let isPartner = false;

  if (!isCustomer && !isAdmin) {
    if (req.user.role === 'restaurant_owner') {
      isOwner = String(order.restaurant?.owner?._id || order.restaurant?.owner || '') === userId;
    } else if (req.user.role === 'delivery_partner') {
      const partner = await DeliveryPartner.findOne({ user: req.user._id }).select('_id').lean();
      isPartner =
        Boolean(partner) &&
        Boolean(order.deliveryPartner) &&
        String(order.deliveryPartner._id || order.deliveryPartner) === String(partner._id);
    }
    if (!isOwner && !isPartner) throw new ApiError(403, 'Not authorized');
  }

  // Do not expose the restaurant owner's user id to customers or riders.
  if (order.restaurant && typeof order.restaurant === 'object') {
    delete order.restaurant.owner;
  }

  res.json(new ApiResponse(200, order));
});

// @desc    Cancel order
const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  const isCustomer = String(order.customer) === String(req.user._id);
  if (!isCustomer && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized');
  }

  const cancellableStatuses = ['pending', 'confirmed'];
  if (!cancellableStatuses.includes(order.status)) {
    throw new ApiError(400, 'Order cannot be cancelled at this stage');
  }

  order.status = 'cancelled';
  order.cancellationReason =
    String(req.body.reason || '').slice(0, 200) ||
    (isCustomer ? 'Cancelled by customer' : 'Cancelled by admin');
  order.statusHistory.push({ status: 'cancelled', note: order.cancellationReason });
  await order.save();

  // Release the assigned rider so they can take another order.
  if (order.deliveryPartner) {
    await DeliveryPartner.findOneAndUpdate(
      { _id: order.deliveryPartner, currentOrder: order._id },
      { $set: { currentOrder: null } }
    );
    await sendNotification(order.deliveryPartner, {
      title: 'Delivery Cancelled',
      message: `Order #${order.orderNumber} was cancelled. You are free for new deliveries.`,
      type: 'delivery',
      data: { orderId: order._id },
    });
  }

  const restaurant = await Restaurant.findById(order.restaurant).select('owner');
  if (restaurant?.owner) {
    await sendNotification(restaurant.owner, {
      title: 'Order Cancelled',
      message: `Order #${order.orderNumber} was cancelled. ${order.cancellationReason}`,
      type: 'order',
      data: { orderId: order._id },
    });
  }

  res.json(new ApiResponse(200, order, 'Order cancelled'));
});

// @desc    Get all orders (admin)
const getAllOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePageLimit(req.query, 20, 100);
  const { status, restaurant } = req.query;

  const filter = {};
  if (status && ORDER_STATUSES.includes(status)) filter.status = status;
  if (restaurant) filter.restaurant = restaurant;

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('restaurant', 'name address')
    .populate('customer', 'name phone');

  res.json(new ApiResponse(200, { orders, total, page, pages: Math.max(Math.ceil(total / limit), 1) }));
});

// @desc    Get restaurant's orders (restaurant owner)
const getRestaurantOrders = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, 'Restaurant not found');

  const { page, limit, skip } = parsePageLimit(req.query, 20, 100);
  const { status } = req.query;

  const filter = { restaurant: restaurant._id };
  if (status && ORDER_STATUSES.includes(status)) filter.status = status;

  const total = await Order.countDocuments(filter);
  const orders = await Order.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('customer', 'name phone')
    .populate({ path: 'deliveryPartner', populate: { path: 'user', select: 'name phone' } });

  res.json(new ApiResponse(200, { orders, total, page, pages: Math.max(Math.ceil(total / limit), 1) }));
});

// @desc    Update order status (restaurant owner, assigned delivery partner or admin)
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const note = String(req.body.note || '').slice(0, 200);

  if (!ORDER_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid order status');
  }

  const order = await Order.findById(req.params.id).populate('restaurant');
  if (!order) throw new ApiError(404, 'Order not found');

  const userId = String(req.user._id);
  const role = req.user.role;

  let allowedTransitions;
  if (role === 'admin') {
    allowedTransitions = VALID_TRANSITIONS;
  } else if (role === 'restaurant_owner') {
    if (!order.restaurant || String(order.restaurant.owner) !== userId) {
      throw new ApiError(403, 'You can only update orders for your own restaurant');
    }
    allowedTransitions = OWNER_TRANSITIONS;
  } else if (role === 'delivery_partner') {
    const partner = await DeliveryPartner.findOne({ user: req.user._id }).select('_id isApproved');
    if (!partner) throw new ApiError(403, 'Delivery profile not found');
    if (!partner.isApproved) throw new ApiError(403, 'Your account is pending admin approval');
    if (!order.deliveryPartner || String(order.deliveryPartner) !== String(partner._id)) {
      throw new ApiError(403, 'This order is not assigned to you');
    }
    allowedTransitions = PARTNER_TRANSITIONS;
  } else {
    throw new ApiError(403, 'You do not have permission to update order status');
  }

  const allowedNext = allowedTransitions[order.status] || [];
  if (!allowedNext.includes(status)) {
    throw new ApiError(400, `Cannot change order status from ${order.status} to ${status}`);
  }

  order.status = status;
  order.statusHistory.push({ status, note });

  if (status === 'delivered') {
    order.actualDeliveryTime = new Date();
    // Cash collected at the door means the order is settled.
    loyaltyService.applyCodPaymentOnDelivery(order);
    // Update delivery partner earnings (transition guard prevents double credit).
    if (order.deliveryPartner) {
      await DeliveryPartner.findByIdAndUpdate(order.deliveryPartner, {
        $inc: { totalDeliveries: 1, totalEarnings: 40 },
        $set: { currentOrder: null },
      });
    }
  }

  if (status === 'cancelled') {
    order.cancellationReason = note || (role === 'restaurant_owner' ? 'Rejected by restaurant' : 'Cancelled');
    if (order.deliveryPartner) {
      await DeliveryPartner.findOneAndUpdate(
        { _id: order.deliveryPartner, currentOrder: order._id },
        { $set: { currentOrder: null } }
      );
    }
  }

  // Auto-assign an available delivery partner when order is ready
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
    message: `Your order #${order.orderNumber} is now ${String(status).replace('_', ' ')}`,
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
