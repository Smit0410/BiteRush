const DeliveryPartner = require('../models/DeliveryPartner');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const sendNotification = require('../utils/sendNotification');
const loyaltyService = require('../services/loyaltyService');

const VEHICLE_TYPES = ['bike', 'cycle', 'scooter', 'motorcycle', 'bicycle'];

const normalizeVehicleNumber = (value) => String(value || '').toUpperCase().replace(/\s+/g, ' ').trim();

// Only the fleet fields a rider is allowed to set. Anything else in the body
// (isApproved, totalEarnings, user, ...) is ignored on purpose.
const readFleetPayload = (body = {}) => {
  const vehicleType = String(body.vehicleType || '').toLowerCase();
  const vehicleNumber = normalizeVehicleNumber(body.vehicleNumber);

  if (!VEHICLE_TYPES.includes(vehicleType)) {
    throw new ApiError(400, 'Please select a valid vehicle type');
  }
  if (!vehicleNumber) {
    throw new ApiError(400, 'Vehicle registration number is required');
  }
  if (vehicleNumber.length < 4 || vehicleNumber.length > 20) {
    throw new ApiError(400, 'Please enter a valid vehicle registration number');
  }

  const payload = { vehicleType, vehicleNumber };

  if (body.documents && typeof body.documents === 'object') {
    payload.documents = {
      license: String(body.documents.license || ''),
      idProof: String(body.documents.idProof || ''),
    };
  }

  return payload;
};

// @desc    Register as delivery partner
// @route   POST /api/delivery/register
// @access  Private (delivery_partner)
const registerDeliveryPartner = asyncHandler(async (req, res) => {
  if (req.user.role !== 'delivery_partner') {
    throw new ApiError(403, 'Only delivery partner accounts can create a rider profile');
  }

  const payload = readFleetPayload(req.body);
  const existing = await DeliveryPartner.findOne({ user: req.user._id });

  if (existing) {
    if (existing.isApproved) {
      throw new ApiError(400, 'You are already registered as a delivery partner');
    }

    // An unapproved rider re-submitting the form just updates their details.
    existing.vehicleType = payload.vehicleType;
    existing.vehicleNumber = payload.vehicleNumber;
    await existing.save();

    return res.json(new ApiResponse(200, existing, 'Rider details updated. Awaiting admin approval.'));
  }

  const partner = await DeliveryPartner.create({ user: req.user._id, ...payload });
  res.status(201).json(new ApiResponse(201, partner, 'Registered! Awaiting admin approval.'));
});

// @desc    Get my delivery profile
// @route   GET /api/delivery/profile
// @access  Private (delivery_partner)
const getDeliveryProfile = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id }).populate('user', 'name email phone avatar');
  if (!partner) throw new ApiError(404, 'Delivery profile not found');
  res.json(new ApiResponse(200, partner));
});

// @desc    Update delivery profile
// @route   PUT /api/delivery/profile
// @access  Private (delivery_partner)
const updateDeliveryProfile = asyncHandler(async (req, res) => {
  const payload = readFleetPayload(req.body);

  const partner = await DeliveryPartner.findOneAndUpdate(
    { user: req.user._id },
    payload,
    { new: true, runValidators: true }
  ).populate('user', 'name email phone');

  if (!partner) throw new ApiError(404, 'Delivery profile not found');
  res.json(new ApiResponse(200, partner, 'Profile updated'));
});

// @desc    Toggle online/offline status
const toggleOnlineStatus = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(404, 'Delivery profile not found');
  if (!partner.isApproved) throw new ApiError(403, 'Your account is pending admin approval');

  partner.isOnline = !partner.isOnline;
  await partner.save();
  res.json(new ApiResponse(200, { isOnline: partner.isOnline }, `You are now ${partner.isOnline ? 'Online' : 'Offline'}`));
});

// @desc    Get assigned deliveries
const getAssignedDeliveries = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(404, 'Delivery profile not found');

  const orders = await Order.find({
    deliveryPartner: partner._id,
    status: { $in: ['picked_up', 'on_the_way', 'ready'] },
  })
    .populate('restaurant', 'name address phone logo')
    .populate('customer', 'name phone')
    .sort({ createdAt: -1 });

  res.json(new ApiResponse(200, orders));
});

// @desc    Accept delivery
const acceptDelivery = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(404, 'Profile not found');

  const order = await Order.findById(req.params.orderId);
  if (!order) throw new ApiError(404, 'Order not found');

  if (order.deliveryPartner?.toString() !== partner._id.toString()) {
    throw new ApiError(403, 'This order is not assigned to you');
  }

  order.status = 'picked_up';
  order.statusHistory.push({ status: 'picked_up', note: 'Delivery partner picked up the order' });
  await order.save();

  res.json(new ApiResponse(200, order, 'Delivery accepted'));
});

// @desc    Update delivery status
const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(404, 'Profile not found');

  const order = await Order.findById(req.params.orderId);
  if (!order) throw new ApiError(404, 'Order not found');

  if (order.deliveryPartner?.toString() !== partner._id.toString()) {
    throw new ApiError(403, 'Not your order');
  }

  const allowed = ['picked_up', 'on_the_way', 'delivered'];
  if (!allowed.includes(status)) throw new ApiError(400, 'Invalid delivery status');

  order.status = status;
  order.statusHistory.push({ status, note: `Updated by delivery partner` });

  if (status === 'delivered') {
    order.actualDeliveryTime = new Date();
    loyaltyService.applyCodPaymentOnDelivery(order);
    partner.totalDeliveries += 1;
    partner.totalEarnings += 40; // ₹40 per delivery
    partner.currentOrder = null;
    await partner.save();
  }

  await order.save();

  await sendNotification(order.customer, {
    title: 'Order Update',
    message: `Your order is ${status.replace('_', ' ')}`,
    type: 'delivery',
    data: { orderId: order._id },
  });

  if (status === 'delivered') {
    await loyaltyService.processOrderRewards(order).catch((error) =>
      console.error('Loyalty processing failed:', error.message)
    );
  }

  res.json(new ApiResponse(200, order, 'Status updated'));
});

// @desc    Get delivery history
const getDeliveryHistory = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(404, 'Profile not found');

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const total = await Order.countDocuments({ deliveryPartner: partner._id, status: 'delivered' });
  const orders = await Order.find({ deliveryPartner: partner._id, status: 'delivered' })
    .skip(skip).limit(limit).sort({ actualDeliveryTime: -1 })
    .populate('restaurant', 'name').populate('customer', 'name');

  res.json(new ApiResponse(200, { orders, total, page, pages: Math.ceil(total / limit) }));
});

// @desc    Get earnings summary
const getEarnings = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(404, 'Profile not found');

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayDeliveries = await Order.countDocuments({
    deliveryPartner: partner._id,
    status: 'delivered',
    actualDeliveryTime: { $gte: today },
  });

  res.json(new ApiResponse(200, {
    totalEarnings: partner.totalEarnings,
    totalDeliveries: partner.totalDeliveries,
    todayEarnings: todayDeliveries * 40,
    todayDeliveries,
  }));
});

// @desc    Get all delivery partners (admin)
const getAllDeliveryPartners = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.isApproved === 'true') filter.isApproved = true;
  if (req.query.isApproved === 'false') filter.isApproved = false;

  const total = await DeliveryPartner.countDocuments(filter);
  const partners = await DeliveryPartner.find(filter)
    .skip(skip).limit(limit)
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 });

  res.json(new ApiResponse(200, { partners, total, page, pages: Math.ceil(total / limit) }));
});

// @desc    Approve delivery partner (admin)
const approveDeliveryPartner = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findByIdAndUpdate(
    req.params.id,
    { isApproved: true },
    { new: true }
  ).populate('user', 'name _id');

  if (!partner) throw new ApiError(404, 'Delivery partner not found');

  await sendNotification(partner.user._id, {
    title: 'Account Approved!',
    message: 'Your delivery partner account has been approved. You can now go online and accept deliveries.',
    type: 'system',
  });

  res.json(new ApiResponse(200, partner, 'Delivery partner approved'));
});

module.exports = {
  registerDeliveryPartner, getDeliveryProfile, updateDeliveryProfile,
  toggleOnlineStatus, getAssignedDeliveries, acceptDelivery,
  updateDeliveryStatus, getDeliveryHistory, getEarnings,
  getAllDeliveryPartners, approveDeliveryPartner,
};
