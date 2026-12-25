const fs = require('fs');
const DeliveryPartner = require('../models/DeliveryPartner');
const Order = require('../models/Order');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const sendNotification = require('../utils/sendNotification');
const loyaltyService = require('../services/loyaltyService');
const { normalizePartnerVerification } = require('../utils/deliveryVerification');
const {
  resolvePrivateFilePath,
  removePrivateFile,
  PRIVATE_UPLOAD_DIR,
} = require('../middleware/privateUpload');

const VEHICLE_TYPES = ['bike', 'cycle', 'scooter', 'motorcycle', 'bicycle'];
const DOC_TYPE_TO_FIELD = {
  license: ['documents', 'licenseFile'],
  idProof: ['documents', 'idProofFile'],
  profilePhoto: ['profilePhoto'],
};

const normalizeVehicleNumber = (value) => String(value || '').toUpperCase().replace(/\s+/g, ' ').trim();
const normalizeLicenceNumber = (value) => String(value || '').toUpperCase().replace(/\s+/g, ' ').trim();
const normalizePhone = (value) => {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
};

// Hide internal disk filenames from every API response.
const publicFileMeta = (meta = {}) => ({
  uploaded: Boolean(meta && meta.filename),
  originalName: meta?.originalName || '',
  mimeType: meta?.mimeType || '',
  size: meta?.size || 0,
  uploadedAt: meta?.uploadedAt || null,
});

const serializePartner = (partner) => {
  if (!partner) return partner;
  const obj = typeof partner.toObject === 'function' ? partner.toObject() : { ...partner };
  const docs = obj.documents || {};
  const verification = normalizePartnerVerification(obj);
  return {
    ...obj,
    verificationStatus: verification.verificationStatus,
    isApproved: verification.isApproved,
    documents: {
      licenseFile: publicFileMeta(docs.licenseFile),
      idProofFile: publicFileMeta(docs.idProofFile),
    },
    profilePhoto: publicFileMeta(obj.profilePhoto),
    verificationHistory: Array.isArray(obj.verificationHistory) ? obj.verificationHistory : [],
  };
};

// Riders can only use fleet features after an admin approves their verification.
const assertApproved = (partner) => {
  if (partner.isApproved) return;
  if (partner.verificationStatus === 'rejected') {
    throw new ApiError(403, 'Your verification was rejected. Update your details and resubmit.');
  }
  if (partner.verificationStatus === 'resubmission_required') {
    throw new ApiError(403, 'Please update your details and resubmit for verification.');
  }
  if (partner.verificationStatus === 'under_review') {
    throw new ApiError(403, 'Your verification is under review');
  }
  throw new ApiError(403, 'Your account is pending admin approval');
};

const readAddress = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const address = {
    line1: String(raw.line1 || '').trim(),
    area: String(raw.area || '').trim(),
    city: String(raw.city || '').trim() || 'Ahmedabad',
    state: String(raw.state || '').trim() || 'Gujarat',
    pincode: String(raw.pincode || '').trim(),
  };
  if (address.line1.length > 150 || address.area.length > 100) {
    throw new ApiError(400, 'Address is too long');
  }
  if (address.pincode && !/^\d{6}$/.test(address.pincode)) {
    throw new ApiError(400, 'Please enter a valid 6-digit pincode');
  }
  return address;
};

// Only the fleet fields a rider is allowed to set. Anything else in the body
// (isApproved, verificationStatus, totalEarnings, user, ...) is ignored on purpose.
const readFleetPayload = (body = {}, { requireVehicle = true } = {}) => {
  const payload = {};

  const vehicleType = String(body.vehicleType || '').toLowerCase();
  const vehicleNumber = normalizeVehicleNumber(body.vehicleNumber);

  if (requireVehicle || body.vehicleType !== undefined) {
    if (!VEHICLE_TYPES.includes(vehicleType)) {
      throw new ApiError(400, 'Please select a valid vehicle type');
    }
    payload.vehicleType = vehicleType;
  }
  if (requireVehicle || body.vehicleNumber !== undefined) {
    if (!vehicleNumber) {
      throw new ApiError(400, 'Vehicle registration number is required');
    }
    if (vehicleNumber.length < 4 || vehicleNumber.length > 20) {
      throw new ApiError(400, 'Please enter a valid vehicle registration number');
    }
    payload.vehicleNumber = vehicleNumber;
  }

  if (body.licenceNumber !== undefined) {
    const licenceNumber = normalizeLicenceNumber(body.licenceNumber);
    if (licenceNumber && (licenceNumber.length < 5 || licenceNumber.length > 30)) {
      throw new ApiError(400, 'Please enter a valid driving licence number');
    }
    payload.licenceNumber = licenceNumber;
  }

  if (body.address !== undefined) {
    const address = readAddress(body.address);
    if (address) payload.address = address;
  }

  return payload;
};

const validateVerificationRequirements = (partner) => {
  const missing = [];
  if (!partner.licenceNumber || partner.licenceNumber.length < 5) missing.push('driving licence number');
  const address = partner.address || {};
  if (!address.line1) missing.push('address line');
  if (!address.area) missing.push('area');
  if (!address.city) missing.push('city');
  if (!/^\d{6}$/.test(address.pincode || '')) missing.push('6-digit pincode');
  if (!partner.documents?.licenseFile?.filename) missing.push('driving licence document');
  if (!partner.documents?.idProofFile?.filename) missing.push('ID proof document');
  return missing;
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
    if (payload.licenceNumber !== undefined) existing.licenceNumber = payload.licenceNumber;
    if (payload.address) existing.address = payload.address;
    await existing.save();

    return res.json(new ApiResponse(200, serializePartner(existing), 'Rider details updated. Awaiting admin approval.'));
  }

  const partner = await DeliveryPartner.create({ user: req.user._id, ...payload });
  res.status(201).json(new ApiResponse(201, serializePartner(partner), 'Registered! Awaiting admin approval.'));
});

// @desc    Get my delivery profile
// @route   GET /api/delivery/profile
// @access  Private (delivery_partner)
const getDeliveryProfile = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id }).populate('user', 'name email phone avatar');
  if (!partner) throw new ApiError(404, 'Delivery profile not found');
  res.json(new ApiResponse(200, serializePartner(partner)));
});

// @desc    Update delivery profile
// @route   PUT /api/delivery/profile
// @access  Private (delivery_partner)
const updateDeliveryProfile = asyncHandler(async (req, res) => {
  const payload = readFleetPayload(req.body);

  // Validate the phone before saving anything so a bad value cannot leave a
  // half-applied update behind.
  let phone = null;
  if (req.body.phone !== undefined && req.body.phone !== '') {
    phone = normalizePhone(req.body.phone);
    if (!/^[6-9]\d{9}$/.test(phone)) {
      throw new ApiError(400, 'Please enter a valid 10-digit Indian mobile number');
    }
  }

  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(404, 'Delivery profile not found');

  Object.assign(partner, payload);
  await partner.save();

  if (phone) {
    await User.findByIdAndUpdate(req.user._id, { phone });
  }

  const populated = await DeliveryPartner.findById(partner._id).populate('user', 'name email phone');
  res.json(new ApiResponse(200, serializePartner(populated), 'Profile updated'));
});

// @desc    Upload a verification document
// @route   POST /api/delivery/documents
// @access  Private (delivery_partner)
const uploadVerificationDocument = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'Please select a file to upload');

  const type = String(req.body.type || '').trim();
  const fieldPath = DOC_TYPE_TO_FIELD[type];
  if (!fieldPath) {
    removePrivateFile(req.file.filename);
    throw new ApiError(400, 'Document type must be license, idProof or profilePhoto');
  }

  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) {
    removePrivateFile(req.file.filename);
    throw new ApiError(404, 'Delivery profile not found');
  }
  if (partner.isApproved) {
    removePrivateFile(req.file.filename);
    throw new ApiError(400, 'Your documents are already approved. Contact support to change them.');
  }

  const meta = {
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    uploadedAt: new Date(),
  };

  const oldMeta = fieldPath.length === 2
    ? partner[fieldPath[0]]?.[fieldPath[1]]
    : partner[fieldPath[0]];
  const oldFilename = oldMeta?.filename;

  if (fieldPath.length === 2) {
    partner[fieldPath[0]][fieldPath[1]] = meta;
  } else {
    partner[fieldPath[0]] = meta;
  }
  await partner.save();

  if (oldFilename && oldFilename !== meta.filename) removePrivateFile(oldFilename);

  const populated = await DeliveryPartner.findById(partner._id).populate('user', 'name email phone');
  res.json(new ApiResponse(200, serializePartner(populated), 'Document uploaded'));
});

// @desc    Submit verification for admin review
// @route   POST /api/delivery/verification/submit
// @access  Private (delivery_partner)
const submitVerification = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id }).populate('user', 'name email phone');
  if (!partner) throw new ApiError(404, 'Delivery profile not found');

  if (partner.isApproved || partner.verificationStatus === 'approved') {
    throw new ApiError(400, 'Your account is already approved');
  }
  if (partner.verificationStatus === 'under_review') {
    throw new ApiError(400, 'Your verification is already under review');
  }

  const missing = validateVerificationRequirements(partner);
  if (missing.length > 0) {
    throw new ApiError(400, `Please complete: ${missing.join(', ')}`);
  }

  const now = new Date();
  partner.verificationStatus = 'under_review';
  partner.rejectionReason = '';
  partner.submittedAt = now;
  partner.verificationHistory.push({
    status: 'under_review',
    note: 'Submitted by delivery partner',
    by: req.user._id,
    at: now,
  });
  await partner.save();

  await sendNotification(partner.user._id, {
    title: 'Verification Submitted',
    message: 'Your documents were sent to the admin team for review. We will notify you when the review is complete.',
    type: 'verification',
    data: { partnerId: partner._id, status: 'under_review' },
  });

  const admins = await User.find({ role: 'admin' }).select('_id');
  await Promise.all(
    admins.map((admin) =>
      sendNotification(admin._id, {
        title: 'New Rider Verification',
        message: `${partner.user?.name || 'A delivery partner'} submitted documents for review.`,
        type: 'verification',
        data: { partnerId: partner._id, status: 'under_review' },
      })
    )
  );

  res.json(new ApiResponse(200, serializePartner(partner), 'Verification submitted for review'));
});

// @desc    Toggle online/offline status
const toggleOnlineStatus = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(404, 'Delivery profile not found');
  assertApproved(partner);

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

// Only these forward moves are allowed, so a rider can never skip or reverse a
// stage (and can never be paid twice for the same order).
const DELIVERY_TRANSITIONS = {
  ready: 'picked_up',
  picked_up: 'on_the_way',
  on_the_way: 'delivered',
};

// @desc    Accept delivery
const acceptDelivery = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findOne({ user: req.user._id });
  if (!partner) throw new ApiError(404, 'Profile not found');
  assertApproved(partner);

  const order = await Order.findById(req.params.orderId);
  if (!order) throw new ApiError(404, 'Order not found');

  if (order.deliveryPartner?.toString() !== partner._id.toString()) {
    throw new ApiError(403, 'This order is not assigned to you');
  }

  if (order.status !== 'ready') {
    throw new ApiError(400, `Order is ${order.status} and cannot be picked up now`);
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
  assertApproved(partner);

  const order = await Order.findById(req.params.orderId);
  if (!order) throw new ApiError(404, 'Order not found');

  if (order.deliveryPartner?.toString() !== partner._id.toString()) {
    throw new ApiError(403, 'Not your order');
  }

  const expectedNext = DELIVERY_TRANSITIONS[order.status];
  if (!expectedNext || expectedNext !== status) {
    throw new ApiError(400, `Cannot change order status from ${order.status} to ${status}`);
  }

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

  const status = String(req.query.verificationStatus || '').trim();
  if (status) {
    if (!DeliveryPartner.VERIFICATION_STATUSES.includes(status)) {
      throw new ApiError(400, 'Invalid verification status');
    }
    filter.verificationStatus = status;
  }

  const search = String(req.query.search || '').trim();
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const users = await User.find({
      $or: [{ name: regex }, { email: regex }, { phone: regex }],
    }).select('_id');
    filter.$or = [
      { user: { $in: users.map((u) => u._id) } },
      { vehicleNumber: regex },
      { licenceNumber: regex },
    ];
  }

  const total = await DeliveryPartner.countDocuments(filter);
  const partners = await DeliveryPartner.find(filter)
    .skip(skip).limit(limit)
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 });

  res.json(new ApiResponse(200, {
    partners: partners.map(serializePartner),
    total,
    page,
    pages: Math.ceil(total / limit),
  }));
});

// @desc    Get one delivery partner with verification details (admin)
const getDeliveryPartnerById = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findById(req.params.id).populate('user', 'name email phone avatar');
  if (!partner) throw new ApiError(404, 'Delivery partner not found');
  res.json(new ApiResponse(200, serializePartner(partner)));
});

// @desc    Stream a private verification document (admin only)
const getDeliveryPartnerDocument = asyncHandler(async (req, res) => {
  const docType = String(req.params.docType || '').trim();
  const fieldPath = DOC_TYPE_TO_FIELD[docType];
  if (!fieldPath) throw new ApiError(400, 'Document type must be license, idProof or profilePhoto');

  const partner = await DeliveryPartner.findById(req.params.id).select('documents profilePhoto');
  if (!partner) throw new ApiError(404, 'Delivery partner not found');

  const meta = fieldPath.length === 2
    ? partner.documents?.[fieldPath[1]]
    : partner[fieldPath[0]];
  const fullPath = resolvePrivateFilePath(meta?.filename);
  if (!fullPath || !fs.existsSync(fullPath)) {
    throw new ApiError(404, 'Document not found');
  }

  const ext = require('path').extname(fullPath);
  res.setHeader('Content-Type', meta.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${docType}${ext}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const stream = fs.createReadStream(fullPath);
  stream.on('error', () => {
    if (!res.headersSent) res.status(500).json({ success: false, statusCode: 500, message: 'Could not read document' });
    else res.end();
  });
  stream.pipe(res);
});

const applyVerificationDecision = async (partner, { status, reason = '', adminId }) => {
  const allowed = ['approved', 'rejected', 'resubmission_required'];
  if (!allowed.includes(status)) {
    throw new ApiError(400, 'Status must be approved, rejected or resubmission_required');
  }

  const note = String(reason || '').trim();
  if ((status === 'rejected' || status === 'resubmission_required') && note.length < 3) {
    throw new ApiError(400, 'Please give a reason for this decision');
  }
  if (note.length > 500) {
    throw new ApiError(400, 'Reason is too long');
  }

  const now = new Date();
  partner.verificationStatus = status;
  partner.isApproved = status === 'approved';
  partner.reviewedAt = now;
  partner.rejectionReason = status === 'approved' ? '' : note;

  if (status !== 'approved') partner.isOnline = false;

  partner.verificationHistory.push({
    status,
    note: status === 'approved' ? note || 'Approved by admin' : note,
    by: adminId || null,
    at: now,
  });

  await partner.save();

  const messages = {
    approved: {
      title: 'Account Approved!',
      message: 'Your delivery partner account has been approved. You can now go online and accept deliveries.',
    },
    rejected: {
      title: 'Verification Rejected',
      message: `Your rider verification was rejected. Reason: ${note}. Update your documents and resubmit.`,
    },
    resubmission_required: {
      title: 'Resubmission Required',
      message: `Please update your verification details and resubmit. Reason: ${note}`,
    },
  };

  await sendNotification(partner.user._id || partner.user, {
    ...messages[status],
    type: 'verification',
    data: { partnerId: partner._id, status },
  });

  return partner;
};

// @desc    Approve / reject / request resubmission (admin)
// @route   PATCH /api/delivery/:id/verification
// @access  Private (admin)
const updatePartnerVerification = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findById(req.params.id);
  if (!partner) throw new ApiError(404, 'Delivery partner not found');

  await applyVerificationDecision(partner, {
    status: req.body.status,
    reason: req.body.reason,
    adminId: req.user._id,
  });

  const populated = await DeliveryPartner.findById(partner._id).populate('user', 'name email phone');
  res.json(new ApiResponse(200, serializePartner(populated), `Verification ${partner.verificationStatus.replace('_', ' ')}`));
});

// @desc    Approve delivery partner (legacy alias kept for old clients)
// @route   PUT /api/delivery/:id/approve
// @access  Private (admin)
const approveDeliveryPartner = asyncHandler(async (req, res) => {
  const partner = await DeliveryPartner.findById(req.params.id);
  if (!partner) throw new ApiError(404, 'Delivery partner not found');

  await applyVerificationDecision(partner, {
    status: 'approved',
    adminId: req.user._id,
  });

  const populated = await DeliveryPartner.findById(partner._id).populate('user', 'name email phone');
  res.json(new ApiResponse(200, serializePartner(populated), 'Delivery partner approved'));
});

module.exports = {
  registerDeliveryPartner, getDeliveryProfile, updateDeliveryProfile,
  uploadVerificationDocument, submitVerification,
  toggleOnlineStatus, getAssignedDeliveries, acceptDelivery,
  updateDeliveryStatus, getDeliveryHistory, getEarnings,
  getAllDeliveryPartners, getDeliveryPartnerById, getDeliveryPartnerDocument,
  updatePartnerVerification, approveDeliveryPartner,
  PRIVATE_UPLOAD_DIR,
};
