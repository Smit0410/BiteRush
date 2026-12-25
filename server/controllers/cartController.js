const Cart = require('../models/Cart');
const Dish = require('../models/Dish');
const Restaurant = require('../models/Restaurant');
const Coupon = require('../models/Coupon');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

const MAX_QTY = 99;

const EMPTY_COUPON = { code: null, discountType: null, discountValue: 0, maxDiscount: null };

// Return the same restaurant fields as GET /cart so the client can always read
// the restaurant name, delivery fee and minimum order after a change.
const populateRestaurant = async (cart) => {
  await cart.populate('restaurant', 'name logo deliveryFee minOrder');
  return cart;
};

// Quantity must be a whole number between 1 and MAX_QTY.
const parseQty = (value, { allowZero = false } = {}) => {
  const qty = Number(value);
  if (!Number.isInteger(qty)) throw new ApiError(400, 'Quantity must be a whole number');
  if (qty < 0) throw new ApiError(400, 'Quantity cannot be negative');
  if (qty === 0) {
    if (allowZero) return 0;
    throw new ApiError(400, 'Quantity must be at least 1');
  }
  if (qty > MAX_QTY) throw new ApiError(400, `You can order up to ${MAX_QTY} of one item`);
  return qty;
};

const calculateTotals = (cart) => {
  cart.subtotal = cart.items.reduce((sum, item) => sum + item.price * item.qty, 0);

  let discount = 0;
  if (cart.coupon && cart.coupon.code) {
    if (cart.coupon.discountType === 'percentage') {
      discount = (cart.subtotal * cart.coupon.discountValue) / 100;
      if (cart.coupon.maxDiscount) discount = Math.min(discount, cart.coupon.maxDiscount);
    } else {
      discount = cart.coupon.discountValue;
    }
    discount = Math.min(discount, cart.subtotal);
  }

  cart.discount = Math.round(discount);
  cart.total = Math.max(0, cart.subtotal + cart.deliveryFee - cart.discount);
  return cart;
};

// @desc    Get cart
const getCart = asyncHandler(async (req, res) => {
  let cart = await Cart.findOne({ user: req.user._id })
    .populate('restaurant', 'name logo deliveryFee minOrder')
    .populate('items.dish', 'name price isAvailable image');

  if (!cart) {
    cart = await Cart.create({ user: req.user._id, items: [] });
  }

  // Older cart items were saved before dish images existed. Use the current
  // dish image when the saved snapshot is empty.
  cart.items.forEach((item) => {
    if (!item.image && item.dish?.image) item.image = item.dish.image;
  });

  res.json(new ApiResponse(200, cart));
});

// @desc    Add to cart
const addToCart = asyncHandler(async (req, res) => {
  const { dishId } = req.body;
  const qty = parseQty(req.body.qty === undefined ? 1 : req.body.qty);

  const dish = await Dish.findById(dishId).populate('restaurant');
  if (!dish) throw new ApiError(404, 'Dish not found');
  if (!dish.isAvailable) throw new ApiError(400, 'Dish is currently unavailable');
  if (!dish.restaurant || !dish.restaurant.isActive || !dish.restaurant.isApproved) {
    throw new ApiError(400, 'Restaurant is not accepting orders');
  }

  let cart = await Cart.findOne({ user: req.user._id });

  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [], restaurant: dish.restaurant._id });
  }

  // Check if cart has items from a different restaurant
  if (cart.restaurant && cart.restaurant.toString() !== dish.restaurant._id.toString() && cart.items.length > 0) {
    throw new ApiError(409, 'Your cart has items from another restaurant. Clear the cart first.', {
      currentRestaurant: cart.restaurant,
    });
  }

  cart.restaurant = dish.restaurant._id;
  cart.deliveryFee = Number.isFinite(Number(dish.restaurant.deliveryFee))
    ? Number(dish.restaurant.deliveryFee)
    : 30;

  const existingItem = cart.items.find((i) => i.dish.toString() === String(dishId));
  if (existingItem) {
    const nextQty = existingItem.qty + qty;
    if (nextQty > MAX_QTY) throw new ApiError(400, `You can order up to ${MAX_QTY} of one item`);
    existingItem.qty = nextQty;
    existingItem.price = dish.discountedPrice || dish.price;
    existingItem.name = dish.name;
    if (!existingItem.image && dish.image) existingItem.image = dish.image;
  } else {
    cart.items.push({
      dish: dish._id,
      name: dish.name,
      price: dish.discountedPrice || dish.price,
      image: dish.image,
      qty,
    });
  }

  calculateTotals(cart);
  await cart.save();
  await populateRestaurant(cart);

  res.json(new ApiResponse(200, cart, 'Item added to cart'));
});

// @desc    Update cart item quantity
const updateCartItem = asyncHandler(async (req, res) => {
  const { dishId } = req.body;
  const qty = parseQty(req.body.qty, { allowZero: true });

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found');

  const item = cart.items.find((i) => i.dish.toString() === String(dishId));
  if (!item) throw new ApiError(404, 'Item not found in cart');

  // Re-check the live dish so a blocked/unavailable item cannot be ordered
  // through a quantity update.
  const dish = await Dish.findById(item.dish).select('name price discountedPrice isAvailable image');
  if (!dish) throw new ApiError(404, 'Dish not found');
  if (qty > 0 && !dish.isAvailable) {
    throw new ApiError(400, 'Dish is currently unavailable');
  }

  if (qty <= 0) {
    cart.items = cart.items.filter((i) => i.dish.toString() !== String(dishId));
    if (cart.items.length === 0) {
      cart.restaurant = null;
      cart.coupon = { ...EMPTY_COUPON };
    }
  } else {
    item.qty = qty;
    item.price = dish.discountedPrice || dish.price;
    item.name = dish.name;
    if (dish.image) item.image = dish.image;
  }

  calculateTotals(cart);
  await cart.save();
  await populateRestaurant(cart);
  res.json(new ApiResponse(200, cart, 'Cart updated'));
});

// @desc    Remove from cart
const removeFromCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found');

  cart.items = cart.items.filter((i) => i.dish.toString() !== String(req.params.dishId));
  if (cart.items.length === 0) {
    cart.restaurant = null;
    cart.coupon = { ...EMPTY_COUPON };
  }

  calculateTotals(cart);
  await cart.save();
  await populateRestaurant(cart);
  res.json(new ApiResponse(200, cart, 'Item removed'));
});

// @desc    Clear cart
const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = [];
    cart.restaurant = null;
    cart.coupon = { ...EMPTY_COUPON };
    calculateTotals(cart);
    await cart.save();
  }
  res.json(new ApiResponse(200, null, 'Cart cleared'));
});

// @desc    Apply coupon
const applyCoupon = asyncHandler(async (req, res) => {
  const rawCode = typeof req.body.code === 'string' ? req.body.code.trim() : '';
  if (!rawCode) throw new ApiError(400, 'Please enter a coupon code');

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) throw new ApiError(400, 'Cart is empty');

  const coupon = await Coupon.findOne({ code: rawCode.toUpperCase(), isActive: true });
  if (!coupon) throw new ApiError(404, 'Invalid coupon code');
  if (new Date() > coupon.expiryDate) throw new ApiError(400, 'Coupon has expired');
  if (cart.subtotal < coupon.minOrderAmount) {
    throw new ApiError(400, `Minimum order amount is ₹${coupon.minOrderAmount}`);
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'Coupon usage limit exceeded');
  }
  if (coupon.usedBy.includes(req.user._id)) {
    throw new ApiError(400, 'You have already used this coupon');
  }
  if (
    coupon.applicableRestaurants?.length &&
    (!cart.restaurant ||
      !coupon.applicableRestaurants.some((id) => String(id) === String(cart.restaurant)))
  ) {
    throw new ApiError(400, 'This coupon is not valid for this restaurant');
  }

  cart.coupon = {
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    maxDiscount: coupon.maxDiscount,
  };

  calculateTotals(cart);
  await cart.save();
  await populateRestaurant(cart);
  res.json(new ApiResponse(200, cart, `Coupon applied! You save ₹${cart.discount}`));
});

// @desc    Remove coupon
const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, 'Cart not found');

  cart.coupon = { ...EMPTY_COUPON };
  calculateTotals(cart);
  await cart.save();
  await populateRestaurant(cart);
  res.json(new ApiResponse(200, cart, 'Coupon removed'));
});

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart, applyCoupon, removeCoupon };
