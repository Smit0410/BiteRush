const express = require('express');
const router = express.Router();
const {
  createOrder,
  getAllOrders,
  getMyOrders,
  getRestaurantOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
} = require('../controllers/orderController');
const { protect, restrictTo } = require('../middleware/auth');

// Customer placing order
router.post('/', protect, restrictTo('customer', 'admin'), createOrder);

// Order lists
router.get('/my-orders', protect, getMyOrders);
router.get('/restaurant', protect, restrictTo('restaurant_owner', 'admin'), getRestaurantOrders);
router.get('/', protect, restrictTo('admin'), getAllOrders);

// Specific order operations
router.put(
  '/:id/status',
  protect,
  restrictTo('restaurant_owner', 'delivery_partner', 'admin'),
  updateOrderStatus
);
router.put('/:id/cancel', protect, restrictTo('customer', 'admin'), cancelOrder);
router.get('/:id', protect, getOrderById);

module.exports = router;
