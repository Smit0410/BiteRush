const express = require('express');
const router = express.Router();
const {
  createReview,
  getRestaurantReviews,
  getMyReviews,
  updateReview,
  deleteReview,
} = require('../controllers/reviewController');
const { protect, restrictTo } = require('../middleware/auth');

router.get('/restaurant/:restaurantId', getRestaurantReviews);
router.get('/my', protect, getMyReviews);
router.post('/', protect, restrictTo('customer'), createReview);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);

module.exports = router;
