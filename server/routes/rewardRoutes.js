const express = require('express');
const router = express.Router();
const {
  getRewardDashboard,
  getStreak,
  getMilestones,
  claimMilestone,
  getWallet,
  getVouchers,
  redeemRewards,
  getRewardBalance,
  getRewardHistory,
  getReferral,
  validateReferralCode,
  getDonationImpact,
  getBirthday,
  applyReferralCode,
} = require('../controllers/loyaltyController');
const { protect, restrictTo } = require('../middleware/auth');

// Public: the register form validates a friend's code before submitting.
router.get('/referral/validate', validateReferralCode);

router.use(protect);

router.get('/dashboard', getRewardDashboard);
router.get('/streak', getStreak);
router.get('/milestones', getMilestones);
router.post('/milestones/:week/claim', claimMilestone);

router.get('/wallet', getWallet);
router.get('/vouchers', getVouchers);

router.get('/referral', getReferral);
router.post('/referral/apply', applyReferralCode);

router.get('/donation-impact', getDonationImpact);
router.get('/birthday', getBirthday);

// Legacy endpoints kept for existing clients (profile page, dashboards).
router.get('/balance', getRewardBalance);
router.get('/history', getRewardHistory);
router.post('/redeem', restrictTo('customer'), redeemRewards);

module.exports = router;
