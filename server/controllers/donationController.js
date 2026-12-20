const Donation = require('../models/Donation');
const DonationClaim = require('../models/DonationClaim');
const loyaltyService = require('../services/loyaltyService');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const sendNotification = require('../utils/sendNotification');

// @desc    Create donation
// @route   POST /api/donations
// @access  Private
const createDonation = asyncHandler(async (req, res) => {
  const {
    foodName,
    description,
    quantity,
    unit,
    foodType,
    pickupAddress,
    availableFrom,
    availableTill,
    contactName,
    contactPhone,
  } = req.body;

  if (!foodName || !quantity) {
    throw new ApiError(400, 'Food name and quantity are required');
  }

  let parsedAddress = pickupAddress;
  if (typeof pickupAddress === 'string') {
    try {
      parsedAddress = JSON.parse(pickupAddress);
    } catch (err) {
      parsedAddress = {
        line1: pickupAddress,
        area: req.body.area || 'Unknown',
        city: req.body.city || 'Ahmedabad',
        pincode: req.body.pincode || '',
      };
    }
  }

  let images = [];
  if (req.file) {
    images.push(`/uploads/${req.file.filename}`);
  } else if (req.body.images) {
    images = Array.isArray(req.body.images) ? req.body.images : [req.body.images];
  }

  // Trusted roles (or default approval) get 'available', otherwise 'available'
  const isTrusted = req.user.role === 'admin' || req.user.role === 'restaurant_owner';
  const status = req.body.status || (isTrusted ? 'available' : 'available');

  const donation = await Donation.create({
    donor: req.user._id,
    foodName,
    description: description || '',
    quantity: Number(quantity),
    unit: unit || 'plates',
    foodType: foodType || 'veg',
    pickupAddress: parsedAddress || {
      line1: req.body.line1 || 'Address line',
      area: req.body.area || 'Navrangpura',
      city: req.body.city || 'Ahmedabad',
      pincode: req.body.pincode || '',
    },
    availableFrom: availableFrom || new Date(),
    availableTill: availableTill || new Date(Date.now() + 24 * 60 * 60 * 1000),
    contactName: contactName || req.user.name,
    contactPhone: contactPhone || req.user.phone || '9999999999',
    images,
    status,
  });

  res.status(201).json(new ApiResponse(201, donation, 'Donation created successfully'));
});

// @desc    Get all donations (public, with filters)
// @route   GET /api/donations
// @access  Public
const getAllDonations = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 12;
  const skip = (page - 1) * limit;
  const { status, foodType, search } = req.query;

  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }
  if (foodType && foodType !== 'all') {
    filter.foodType = foodType;
  }
  if (search) {
    filter.$or = [
      { foodName: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { 'pickupAddress.area': { $regex: search, $options: 'i' } },
    ];
  }

  const total = await Donation.countDocuments(filter);
  const donations = await Donation.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('donor', 'name email phone avatar')
    .populate('claimedBy', 'name phone');

  res.json(
    new ApiResponse(200, {
      donations,
      total,
      page,
      pages: Math.ceil(total / limit),
    })
  );
});

// @desc    Get my donations
// @route   GET /api/donations/mine
// @access  Private
const getMyDonations = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { donor: req.user._id };
  const total = await Donation.countDocuments(filter);
  const donations = await Donation.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('claimedBy', 'name phone email');

  res.json(
    new ApiResponse(200, {
      donations,
      total,
      page,
      pages: Math.ceil(total / limit),
    })
  );
});

// @desc    Get single donation by ID
// @route   GET /api/donations/:id
// @access  Public
const getDonationById = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id)
    .populate('donor', 'name email phone avatar')
    .populate('claimedBy', 'name phone email');

  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  res.json(new ApiResponse(200, donation));
});

// @desc    Update donation
// @route   PUT /api/donations/:id
// @access  Private (Donor or Admin)
const updateDonation = asyncHandler(async (req, res) => {
  let donation = await Donation.findById(req.params.id);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  const isDonor = donation.donor.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isDonor && !isAdmin) {
    throw new ApiError(403, 'Not authorized to update this donation');
  }

  if (req.file) {
    req.body.images = [`/uploads/${req.file.filename}`];
  }

  if (typeof req.body.pickupAddress === 'string') {
    try {
      req.body.pickupAddress = JSON.parse(req.body.pickupAddress);
    } catch (e) {
      // Keep existing or leave as is
    }
  }

  donation = await Donation.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate('donor', 'name email phone')
    .populate('claimedBy', 'name phone');

  res.json(new ApiResponse(200, donation, 'Donation updated successfully'));
});

// @desc    Delete donation
// @route   DELETE /api/donations/:id
// @access  Private (Donor or Admin)
const deleteDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  const isDonor = donation.donor.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isDonor && !isAdmin) {
    throw new ApiError(403, 'Not authorized to delete this donation');
  }

  await donation.deleteOne();
  await DonationClaim.deleteMany({ donation: req.params.id });

  res.json(new ApiResponse(200, null, 'Donation deleted successfully'));
});

// @desc    Claim donation
// @route   POST /api/donations/:id/claim
// @access  Private
const claimDonation = asyncHandler(async (req, res) => {
  const now = new Date();

  // Atomically update donation from 'available' to 'claimed'
  const donation = await Donation.findOneAndUpdate(
    { _id: req.params.id, status: 'available' },
    {
      status: 'claimed',
      claimedBy: req.user._id,
      claimedAt: now,
    },
    { new: true }
  ).populate('donor', 'name email phone');

  if (!donation) {
    throw new ApiError(400, 'Already claimed or not available');
  }

  const claim = await DonationClaim.create({
    donation: donation._id,
    claimant: req.user._id,
    status: 'confirmed',
    message: req.body.message || '',
    confirmedAt: now,
  });

  // Notify donor
  await sendNotification(donation.donor._id, {
    title: 'Food Donation Claimed!',
    message: `Your donation "${donation.foodName}" has been claimed by ${req.user.name}.`,
    type: 'donation',
    data: { donationId: donation._id, claimId: claim._id },
  });

  res.json(new ApiResponse(200, { donation, claim }, 'Donation claimed successfully'));
});

// @desc    Complete donation
// @route   PUT /api/donations/:id/complete
// @access  Private (Donor or Admin)
const completeDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) {
    throw new ApiError(404, 'Donation not found');
  }

  const isDonor = donation.donor.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isDonor && !isAdmin) {
    throw new ApiError(403, 'Not authorized to complete this donation');
  }

  donation.status = 'completed';
  donation.completedAt = new Date();

  // Donation bonus points are admin-configurable and only ever credited once
  // the donation actually reaches the completed state.
  if (!donation.rewardIssued) {
    await loyaltyService
      .processDonationReward(donation)
      .catch((error) => console.error('Donation reward failed:', error.message));
    donation.rewardIssued = true;
  }

  await donation.save();

  // Mark claim as completed as well
  await DonationClaim.findOneAndUpdate(
    { donation: donation._id, status: 'confirmed' },
    { status: 'completed', completedAt: new Date() }
  );

  res.json(new ApiResponse(200, donation, 'Donation marked as completed'));
});

// @desc    Get donation statistics
// @route   GET /api/donations/stats
// @access  Public
const getDonationStats = asyncHandler(async (req, res) => {
  const [total, available, claimed, completed] = await Promise.all([
    Donation.countDocuments(),
    Donation.countDocuments({ status: 'available' }),
    Donation.countDocuments({ status: 'claimed' }),
    Donation.countDocuments({ status: 'completed' }),
  ]);

  res.json(
    new ApiResponse(200, {
      total,
      available,
      claimed,
      completed,
    })
  );
});

module.exports = {
  createDonation,
  getAllDonations,
  getMyDonations,
  getDonationById,
  updateDonation,
  deleteDonation,
  claimDonation,
  completeDonation,
  getDonationStats,
};
