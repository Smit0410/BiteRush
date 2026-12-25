const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const Dish = require('../models/Dish');
const Donation = require('../models/Donation');
const DeliveryPartner = require('../models/DeliveryPartner');
const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const { buildOrderFulfillment } = require('../utils/analyticsHelpers');

// @desc    Get Admin Dashboard Statistics
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalCustomers,
    totalRestaurantOwners,
    totalDeliveryPartners,
    totalRestaurants,
    pendingApprovalRestaurants,
    approvedRestaurants,
    totalDishes,
    totalOrders,
    activeOrders,
    deliveredRevenueData,
    totalDonations,
    approvedDeliveryPartners,
    orderStatusRows,
    topRestaurantRows,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'restaurant_owner' }),
    User.countDocuments({ role: 'delivery_partner' }),
    Restaurant.countDocuments(),
    Restaurant.countDocuments({ isApproved: false }),
    Restaurant.countDocuments({ isApproved: true }),
    Dish.countDocuments(),
    Order.countDocuments(),
    Order.countDocuments({
      status: {
        $in: ['pending', 'confirmed', 'preparing', 'ready', 'picked_up', 'on_the_way'],
      },
    }),
    Order.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: null, totalRevenue: { $sum: '$total' } } },
    ]),
    Donation.countDocuments(),
    DeliveryPartner.countDocuments({ isApproved: true }),
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      {
        $group: {
          _id: '$restaurant',
          orders: { $sum: 1 },
          revenue: { $sum: '$total' },
        },
      },
      { $sort: { orders: -1, revenue: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const totalRevenue =
    deliveredRevenueData.length > 0 ? deliveredRevenueData[0].totalRevenue : 0;

  const statusCounts = Object.fromEntries(
    (orderStatusRows || []).map((row) => [row._id, row.count])
  );
  const orderStatusBreakdown = buildOrderFulfillment(statusCounts);

  const topRestaurantIds = (topRestaurantRows || [])
    .map((row) => row._id)
    .filter(Boolean);
  const topRestaurantDocs = topRestaurantIds.length
    ? await Restaurant.find({ _id: { $in: topRestaurantIds } }).select('name address.area')
    : [];
  const restaurantById = new Map(topRestaurantDocs.map((restaurant) => [String(restaurant._id), restaurant]));
  const topRestaurants = (topRestaurantRows || []).map((row) => {
    const restaurant = restaurantById.get(String(row._id));
    return {
      name: restaurant?.name || 'Unknown restaurant',
      area: restaurant?.address?.area || '',
      orders: row.orders || 0,
      revenue: row.revenue || 0,
    };
  });

  const stats = {
    users: {
      total: totalUsers,
      customers: totalCustomers,
      restaurantOwners: totalRestaurantOwners,
      deliveryPartners: totalDeliveryPartners,
    },
    restaurants: {
      total: totalRestaurants,
      pendingApproval: pendingApprovalRestaurants,
      approved: approvedRestaurants,
    },
    dishes: {
      total: totalDishes,
    },
    orders: {
      total: totalOrders,
      active: activeOrders,
      totalRevenue,
    },
    donations: {
      total: totalDonations,
    },
    deliveryPartners: {
      approved: approvedDeliveryPartners,
    },
    totalUsers,
    totalCustomers,
    totalRestaurantOwners,
    totalDeliveryPartners,
    totalRestaurants,
    pendingApprovalRestaurants,
    approvedRestaurants,
    totalDishes,
    totalOrders,
    activeOrders,
    totalRevenue,
    totalDonations,
    orderStatusBreakdown,
    topRestaurants,
  };

  res.json(new ApiResponse(200, stats));
});

// @desc    Get Recent Activities
// @route   GET /api/admin/activities
// @access  Private (Admin)
const getRecentActivities = asyncHandler(async (req, res) => {
  const [recentOrders, recentUsers, recentDonations] = await Promise.all([
    Order.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('restaurant', 'name logo')
      .populate('customer', 'name email phone'),
    User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('-password'),
    Donation.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('donor', 'name email'),
  ]);

  res.json(
    new ApiResponse(200, {
      recentOrders,
      recentUsers,
      recentDonations,
    })
  );
});

// @desc    List every restaurant including pending applications
// @route   GET /api/admin/restaurants
// @access  Private (Admin)
const getRestaurants = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;
  const { search, isApproved, isActive } = req.query;

  const filter = {};
  if (search) filter.name = { $regex: String(search).trim(), $options: 'i' };
  if (isApproved !== undefined && isApproved !== '') filter.isApproved = isApproved === 'true';
  if (isActive !== undefined && isActive !== '') filter.isActive = isActive === 'true';

  const total = await Restaurant.countDocuments(filter);
  const restaurants = await Restaurant.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('owner', 'name email phone');

  res.json(new ApiResponse(200, { restaurants, total, page, pages: Math.max(Math.ceil(total / limit), 1) }));
});

// @desc    List pending restaurant applications
// @route   GET /api/admin/restaurants/pending
// @access  Private (Admin)
const getPendingRestaurants = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ isApproved: false })
    .sort({ createdAt: -1 })
    .populate('owner', 'name email phone');

  res.json(new ApiResponse(200, { restaurants, total: restaurants.length }));
});

// @desc    List restaurant owners with their restaurant counts
// @route   GET /api/admin/owners
// @access  Private (Admin)
const getRestaurantOwners = asyncHandler(async (req, res) => {
  const owners = await User.find({ role: 'restaurant_owner' }).select('-password').sort({ createdAt: -1 });

  const withRestaurants = await Promise.all(
    owners.map(async (owner) => {
      const restaurants = await Restaurant.find({ owner: owner._id }).select('name isApproved isActive');
      return { ...owner.toObject(), restaurants };
    })
  );

  res.json(new ApiResponse(200, { owners: withRestaurants, total: withRestaurants.length }));
});

// @desc    List customers with order counts
// @route   GET /api/admin/customers
// @access  Private (Admin)
const getCustomers = asyncHandler(async (req, res) => {
  const customers = await User.find({ role: 'customer' }).select('-password').sort({ createdAt: -1 });

  const withOrders = await Promise.all(
    customers.map(async (customer) => {
      const orders = await Order.countDocuments({ customer: customer._id });
      return { ...customer.toObject(), totalOrders: orders };
    })
  );

  res.json(new ApiResponse(200, { customers: withOrders, total: withOrders.length }));
});

// @desc    List delivery partners
// @route   GET /api/admin/delivery-partners
// @access  Private (Admin)
const getDeliveryPartnerList = asyncHandler(async (req, res) => {
  const partners = await DeliveryPartner.find()
    .populate('user', 'name email phone isBlocked')
    .sort({ createdAt: -1 });

  res.json(new ApiResponse(200, { partners, total: partners.length }));
});

// @desc    List all dishes across the platform
// @route   GET /api/admin/dishes
// @access  Private (Admin)
const getDishList = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;
  const { search, restaurant } = req.query;

  const filter = {};
  if (search) filter.name = { $regex: String(search).trim(), $options: 'i' };
  if (restaurant) filter.restaurant = restaurant;

  const total = await Dish.countDocuments(filter);
  const dishes = await Dish.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 })
    .populate('category', 'name')
    .populate('restaurant', 'name isApproved');

  res.json(new ApiResponse(200, { dishes, total, page, pages: Math.max(Math.ceil(total / limit), 1) }));
});

module.exports = {
  getDashboardStats,
  getRecentActivities,
  getRestaurants,
  getPendingRestaurants,
  getRestaurantOwners,
  getCustomers,
  getDeliveryPartnerList,
  getDishList,
};
