const express = require('express');
const router = express.Router();
const {
  getAllDishes,
  createDish,
  getDishById,
  getDishesByRestaurant,
  updateDish,
  deleteDish,
  toggleAvailability,
  setAvailability,
} = require('../controllers/dishController');
const { protect, optionalAuth, restrictTo } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Public routes (optionalAuth lets owners/admins see unavailable items)
router.get('/', optionalAuth, getAllDishes);
router.get('/restaurant/:restaurantId', optionalAuth, getDishesByRestaurant);
router.get('/:id', optionalAuth, getDishById);

// Protected routes
router.post('/', protect, restrictTo('restaurant_owner', 'admin'), upload.single('image'), createDish);
router.patch('/:id/availability', protect, setAvailability);
router.put('/:id/toggle-availability', protect, toggleAvailability);
router.put('/:id', protect, upload.single('image'), updateDish);
router.delete('/:id', protect, deleteDish);

module.exports = router;
