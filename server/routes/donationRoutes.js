const express = require('express');
const router = express.Router();
const {
  createDonation,
  getAllDonations,
  getMyDonations,
  getDonationById,
  updateDonation,
  deleteDonation,
  claimDonation,
  completeDonation,
  getDonationStats,
} = require('../controllers/donationController');
const { protect, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public endpoints (optionalAuth lets admins see all statuses and lets the
// serializer expose private contact fields only to authorized viewers)
router.get('/', optionalAuth, getAllDonations);
router.get('/stats', getDonationStats);

// Protected endpoints before :id
router.get('/mine', protect, getMyDonations);
router.post('/', protect, upload.single('image'), createDonation);

// ID-specific endpoints
router.get('/:id', optionalAuth, getDonationById);
router.put('/:id', protect, upload.single('image'), updateDonation);
router.delete('/:id', protect, deleteDonation);
router.post('/:id/claim', protect, claimDonation);
router.put('/:id/complete', protect, completeDonation);

module.exports = router;
