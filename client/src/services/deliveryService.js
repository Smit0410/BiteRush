import api from './api';

const deliveryService = {
  register: (data) => api.post('/delivery/register', data),
  getProfile: () => api.get('/delivery/profile'),
  updateProfile: (data) => api.put('/delivery/profile', data),
  toggleOnline: () => api.put('/delivery/toggle-online'),
  getAssigned: () => api.get('/delivery/assigned'),
  accept: (orderId) => api.put(`/delivery/orders/${orderId}/accept`),
  updateStatus: (orderId, status) => api.put(`/delivery/orders/${orderId}/status`, { status }),
  getHistory: (params) => api.get('/delivery/history', { params }),
  getEarnings: () => api.get('/delivery/earnings'),
  getAll: (params) => api.get('/delivery/all', { params }),
  approve: (id) => api.put(`/delivery/${id}/approve`),
};

export default deliveryService;
