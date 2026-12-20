import api from './api';

const restaurantService = {
  getAll: (params) => api.get('/restaurants', { params }),
  getById: (id) => api.get(`/restaurants/${id}`),
  getMyRestaurant: () => api.get('/restaurants/mine'),
  create: (data) => api.post('/restaurants', data),
  update: (id, data) => api.put(`/restaurants/${id}`, data),
  // Let axios/the browser set the multipart boundary itself.
  uploadImages: (formData) => api.post('/restaurants/images', formData),
  approve: (id) => api.put(`/restaurants/${id}/approve`),
  reject: (id) => api.put(`/restaurants/${id}/reject`),
  toggleActive: (id) => api.put(`/restaurants/${id}/toggle-active`),
  delete: (id) => api.delete(`/restaurants/${id}`),
  getAnalytics: (id) => api.get(`/restaurants/${id}/analytics`),
};

export default restaurantService;
