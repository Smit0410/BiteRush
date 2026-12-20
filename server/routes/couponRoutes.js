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

// Admin and restaurant owner coupon management
router.get('/', protect, restrictTo('admin', 'restaurant_owner'), getAllCoupons);
router.post('/', protect, restrictTo('admin', 'restaurant_owner'), createCoupon);
router.get('/:id', protect, restrictTo('admin', 'restaurant_owner'), getCouponById);
router.put('/:id', protect, restrictTo('admin', 'restaurant_owner'), updateCoupon);
router.delete('/:id', protect, restrictTo('admin', 'restaurant_owner'), deleteCoupon);

module.exports = router;
