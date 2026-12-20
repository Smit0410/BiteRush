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
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public endpoints
router.get('/', getAllDonations);
router.get('/stats', getDonationStats);

// Protected endpoints before :id
router.get('/mine', protect, getMyDonations);
router.post('/', protect, upload.single('image'), createDonation);

// ID-specific endpoints
router.get('/:id', getDonationById);
router.put('/:id', protect, upload.single('image'), updateDonation);
router.delete('/:id', protect, deleteDonation);
router.post('/:id/claim', protect, claimDonation);
router.put('/:id/complete', protect, completeDonation);

module.exports = router;
