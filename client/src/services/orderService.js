import api from './api';

const orderService = {
  create: (data) => api.post('/orders', data),
  getMyOrders: (params) => api.get('/orders/my-orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  cancel: (id, reason) => api.put(`/orders/${id}/cancel`, { reason }),
  updateStatus: (id, status, note) => api.put(`/orders/${id}/status`, { status, note }),
  getAllOrders: (params) => api.get('/orders', { params }),
  getRestaurantOrders: (params) => api.get('/orders/restaurant', { params }),
};

export default orderService;
