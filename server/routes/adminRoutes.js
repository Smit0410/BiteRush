const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getRecentActivities,
  getRestaurants,
  getPendingRestaurants,
  getRestaurantOwners,
  getCustomers,
  getDeliveryPartnerList,
  getDishList,
} = require('../controllers/adminController');
const {
  getLoyaltySettings,
  updateLoyaltySettings,
  getLoyaltyAnalytics,
  getLoyaltyCustomers,
  getRewardTransactions,
  getRewardVouchers,
  getReferrals,
  adjustPoints,
} = require('../controllers/adminLoyaltyController');
const {
  getAllDeals,
  createDeal,
  updateDeal,
  deleteDeal,
} = require('../controllers/dealController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);
router.use(restrictTo('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/activities', getRecentActivities);

// Platform data listing
router.get('/restaurants', getRestaurants);
router.get('/restaurants/pending', getPendingRestaurants);
router.get('/owners', getRestaurantOwners);
router.get('/customers', getCustomers);
router.get('/delivery-partners', getDeliveryPartnerList);
router.get('/dishes', getDishList);

// Rewards & loyalty management
router.get('/loyalty/settings', getLoyaltySettings);
router.put('/loyalty/settings', updateLoyaltySettings);
router.get('/loyalty/analytics', getLoyaltyAnalytics);
router.get('/loyalty/customers', getLoyaltyCustomers);
router.get('/loyalty/transactions', getRewardTransactions);
router.get('/loyalty/vouchers', getRewardVouchers);
router.get('/loyalty/referrals', getReferrals);
router.post('/loyalty/adjust', adjustPoints);

// Deal of the Day management
router.get('/deals', getAllDeals);
router.post('/deals', createDeal);
router.put('/deals/:id', updateDeal);
router.delete('/deals/:id', deleteDeal);

module.exports = router;
