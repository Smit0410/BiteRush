const Review = require('../models/Review');
const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

// Helper to recalculate restaurant avg rating and review count
const recalculateRestaurantRating = async (restaurantId) => {
  const reviews = await Review.find({ restaurant: restaurantId });
  const totalReviews = reviews.length;
  const avgRating =
    totalReviews > 0
      ? Number((reviews.reduce((sum, r) => sum + r.restaurantRating, 0) / totalReviews).toFixed(1))
      : 0;

  await Restaurant.findByIdAndUpdate(restaurantId, { avgRating, totalReviews });
};

// @desc    Create review
// @route   POST /api/reviews
// @access  Private (Customer with delivered order)
const createReview = asyncHandler(async (req, res) => {
  const {
    restaurant: restaurantId,
    restaurantRating,
    rating,
    restaurantComment,
    comment,
    deliveryRating,
    deliveryComment,
    images,
  } = req.body;

  const targetRestaurant = restaurantId || req.body.restaurantId;
  const finalRating = Number(restaurantRating ?? rating);
  const finalComment = restaurantComment || comment || '';

  if (!targetRestaurant) {
    throw new ApiError(400, 'Restaurant ID is required');
  }

  if (!Number.isFinite(finalRating) || finalRating < 1 || finalRating > 5) {
    throw new ApiError(400, 'Rating must be a number between 1 and 5');
  }

  let finalDeliveryRating = null;
  if (deliveryRating !== undefined && deliveryRating !== null && deliveryRating !== '') {
    finalDeliveryRating = Number(deliveryRating);
    if (!Number.isFinite(finalDeliveryRating) || finalDeliveryRating < 1 || finalDeliveryRating > 5) {
      throw new ApiError(400, 'Delivery rating must be a number between 1 and 5');
    }
  }

  // Check if restaurant exists
  const restaurant = await Restaurant.findById(targetRestaurant);
  if (!restaurant) {
    throw new ApiError(404, 'Restaurant not found');
  }

  // Check if customer has a delivered order from this restaurant
  const order = await Order.findOne({
    customer: req.user._id,
    restaurant: targetRestaurant,
    status: 'delivered',
  });

  if (!order) {
    throw new ApiError(403, 'You can only review restaurants from which you have a delivered order');
  }

  // Check duplicate review (same user + restaurant)
  const existingReview = await Review.findOne({
    user: req.user._id,
    restaurant: targetRestaurant,
  });

  if (existingReview) {
    throw new ApiError(400, 'You have already reviewed this restaurant');
  }

  const review = await Review.create({
    user: req.user._id,
    restaurant: targetRestaurant,
    order: order._id,
    restaurantRating: finalRating,
    restaurantComment: finalComment,
    deliveryRating: finalDeliveryRating,
    deliveryComment: deliveryComment || '',
    images: images || [],
    isVerified: true,
  });

  // Mark order as rated
  await Order.findByIdAndUpdate(order._id, { isRated: true });

  // Recalculate restaurant ratings
  await recalculateRestaurantRating(targetRestaurant);

  const populatedReview = await Review.findById(review._id).populate('user', 'name avatar');

  res.status(201).json(new ApiResponse(201, populatedReview, 'Review submitted successfully'));
});

// @desc    Get all reviews for a restaurant
// @route   GET /api/reviews/restaurant/:restaurantId
// @access  Public
const getRestaurantReviews = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { restaurant: req.params.restaurantId };
  const total = await Review.countDocuments(filter);
  const reviews = await Review.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('user', 'name avatar');

  res.json(
    new ApiResponse(200, {
      reviews,
      total,
      page,
      pages: Math.ceil(total / limit),
    })
  );
});

// @desc    Get my reviews
// @route   GET /api/reviews/my
// @access  Private
const getMyReviews = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { user: req.user._id };
  const total = await Review.countDocuments(filter);
  const reviews = await Review.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('restaurant', 'name logo address');

  res.json(
    new ApiResponse(200, {
      reviews,
      total,
      page,
      pages: Math.ceil(total / limit),
    })
  );
});

// @desc    Update review
// @route   PUT /api/reviews/:id
// @access  Private (Owner only)
const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  if (review.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to update this review');
  }

  const {
    restaurantRating,
    rating,
    restaurantComment,
    comment,
    deliveryRating,
    deliveryComment,
    images,
  } = req.body;

  if (restaurantRating !== undefined || rating !== undefined) {
    const newRating = Number(restaurantRating !== undefined ? restaurantRating : rating);
    if (!Number.isFinite(newRating) || newRating < 1 || newRating > 5) {
      throw new ApiError(400, 'Rating must be between 1 and 5');
    }
    review.restaurantRating = newRating;
  }

  if (restaurantComment !== undefined || comment !== undefined) {
    review.restaurantComment = restaurantComment !== undefined ? restaurantComment : comment;
  }

  if (deliveryRating !== undefined) {
    if (deliveryRating === null || deliveryRating === '' || deliveryRating === 0) {
      review.deliveryRating = null;
    } else {
      const parsedDelivery = Number(deliveryRating);
      if (!Number.isFinite(parsedDelivery) || parsedDelivery < 1 || parsedDelivery > 5) {
        throw new ApiError(400, 'Delivery rating must be between 1 and 5');
      }
      review.deliveryRating = parsedDelivery;
    }
  }

  if (deliveryComment !== undefined) {
    review.deliveryComment = deliveryComment;
  }

  if (images !== undefined) {
    review.images = images;
  }

  await review.save();
  await recalculateRestaurantRating(review.restaurant);

  const updatedReview = await Review.findById(review._id).populate('user', 'name avatar');
  res.json(new ApiResponse(200, updatedReview, 'Review updated successfully'));
});

// @desc    Delete review
// @route   DELETE /api/reviews/:id
// @access  Private (Owner or Admin)
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  const isOwner = review.user.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Not authorized to delete this review');
  }

  const restaurantId = review.restaurant;
  await review.deleteOne();
  await recalculateRestaurantRating(restaurantId);

  res.json(new ApiResponse(200, null, 'Review deleted successfully'));
});

module.exports = {
  createReview,
  getRestaurantReviews,
  getMyReviews,
  updateReview,
  deleteReview,
};
