const express = require('express');
const router = express.Router();
const {
  createCoupon,
  getAllCoupons,
  getActiveCoupons,
  getCouponById,
  updateCoupon,
  deleteCoupon,
  validateCoupon,
} = require('../controllers/couponController');
const { protect, restrictTo } = require('../middleware/auth');

// Public coupons list
router.get('/active', getActiveCoupons);

// Validate coupon (protected)
router.post('/validate', protect, validateCoupon);

// Admin coupon management
router.get('/', protect, restrictTo('admin'), getAllCoupons);
router.post('/', protect, restrictTo('admin'), createCoupon);
router.get('/:id', protect, restrictTo('admin'), getCouponById);
router.put('/:id', protect, restrictTo('admin'), updateCoupon);
router.delete('/:id', protect, restrictTo('admin'), deleteCoupon);

module.exports = router;
