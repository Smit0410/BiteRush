import api from './api';

const rewardService = {
  getBalance: () => api.get('/rewards/balance'),
  getHistory: () => api.get('/rewards/history'),
  redeem: () => api.post('/rewards/redeem'),
};

export default rewardService;
