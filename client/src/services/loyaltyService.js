import api from './api';

const loyaltyService = {
  // Customer
  getDashboard: () => api.get('/rewards/dashboard'),
  getStreak: () => api.get('/rewards/streak'),
  getMilestones: () => api.get('/rewards/milestones'),
  claimMilestone: (week, choice) =>
    api.post(`/rewards/milestones/${week}/claim`, choice ? { choice } : {}),
  getWallet: () => api.get('/rewards/wallet'),
  getVouchers: () => api.get('/rewards/vouchers'),
  redeemPoints: () => api.post('/rewards/redeem'),
  getReferral: () => api.get('/rewards/referral'),
  applyReferral: (code) => api.post('/rewards/referral/apply', { code }),
  validateReferralCode: (code) => api.get('/rewards/referral/validate', { params: { code } }),
  getDonationImpact: () => api.get('/rewards/donation-impact'),
  getBirthday: () => api.get('/rewards/birthday'),

  // Storefront
  getDeals: (params) => api.get('/deals', { params }),
  getRecommendations: () => api.get('/recommendations'),

  // Admin
  getSettings: () => api.get('/admin/loyalty/settings'),
  updateSettings: (data) => api.put('/admin/loyalty/settings', data),
  getAnalytics: () => api.get('/admin/loyalty/analytics'),
  getCustomers: (params) => api.get('/admin/loyalty/customers', { params }),
  getTransactions: (params) => api.get('/admin/loyalty/transactions', { params }),
  getAdminVouchers: (params) => api.get('/admin/loyalty/vouchers', { params }),
  getAdminReferrals: () => api.get('/admin/loyalty/referrals'),
  adjustPoints: (data) => api.post('/admin/loyalty/adjust', data),

  // Deals (admin)
  getAdminDeals: (params) => api.get('/admin/deals', { params }),
  createDeal: (data) => api.post('/admin/deals', data),
  updateDeal: (id, data) => api.put(`/admin/deals/${id}`, data),
  deleteDeal: (id) => api.delete(`/admin/deals/${id}`),
};

export default loyaltyService;
