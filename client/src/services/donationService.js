import api from './api';

const donationService = {
  getAll: (params) => api.get('/donations', { params }),
  getStats: () => api.get('/donations/stats'),
  getMy: () => api.get('/donations/mine'),
  getById: (id) => api.get(`/donations/${id}`),
  create: (formData) => api.post('/donations', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/donations/${id}`, data),
  delete: (id) => api.delete(`/donations/${id}`),
  claim: (id, message) => api.post(`/donations/${id}/claim`, { message }),
  complete: (id) => api.put(`/donations/${id}/complete`),
};

export default donationService;
