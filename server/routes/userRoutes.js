const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  blockUser,
  unblockUser,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  addFavourite,
  removeFavourite,
  getFavourites,
} = require('../controllers/userController');
const { protect, restrictTo } = require('../middleware/auth');

// Address routes (Customer / Private)
router.get('/addresses', protect, getAddresses);
router.post('/addresses', protect, addAddress);
router.put('/addresses/:id', protect, updateAddress);
router.delete('/addresses/:id', protect, deleteAddress);

// Favourite restaurants routes (Private)
router.get('/favourites', protect, getFavourites);
router.post('/favourites/:restaurantId', protect, addFavourite);
router.delete('/favourites/:restaurantId', protect, removeFavourite);

// User administration routes (Admin only)
router.get('/', protect, restrictTo('admin'), getAllUsers);
router.get('/:id', protect, restrictTo('admin'), getUserById);
router.put('/:id', protect, restrictTo('admin'), updateUser);
router.delete('/:id', protect, restrictTo('admin'), deleteUser);
router.put('/:id/block', protect, restrictTo('admin'), blockUser);
router.put('/:id/unblock', protect, restrictTo('admin'), unblockUser);

module.exports = router;
