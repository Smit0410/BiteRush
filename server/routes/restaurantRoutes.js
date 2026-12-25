const express = require('express');
const router = express.Router();
const {
  createRestaurant,
  getAllRestaurants,
  getMyRestaurant,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant,
  approveRestaurant,
  rejectRestaurant,
  toggleRestaurantActive,
  uploadRestaurantImages,
  getRestaurantAnalytics,
} = require('../controllers/restaurantController');
const { protect, optionalAuth, restrictTo } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes (optionalAuth lets admins request pending/unapproved listings)
router.get('/', optionalAuth, getAllRestaurants);

// Owner-specific routes (place before :id)
router.get('/mine', protect, restrictTo('restaurant_owner'), getMyRestaurant);
router.post('/', protect, restrictTo('restaurant_owner', 'admin'), createRestaurant);
router.post(
  '/images',
  protect,
  restrictTo('restaurant_owner'),
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 },
  ]),
  uploadRestaurantImages
);

// Admin-specific actions (place before or with :id)
router.put('/:id/approve', protect, restrictTo('admin'), approveRestaurant);
router.put('/:id/reject', protect, restrictTo('admin'), rejectRestaurant);
router.delete('/:id', protect, restrictTo('admin'), deleteRestaurant);

// Restaurant management
router.put('/:id/toggle-active', protect, restrictTo('restaurant_owner', 'admin'), toggleRestaurantActive);
router.get('/:id/analytics', protect, restrictTo('restaurant_owner', 'admin'), getRestaurantAnalytics);

// General ID routes
router.get('/:id', optionalAuth, getRestaurantById);
router.put('/:id', protect, restrictTo('restaurant_owner', 'admin'), updateRestaurant);

module.exports = router;
