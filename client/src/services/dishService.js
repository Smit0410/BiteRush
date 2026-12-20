import api from './api';

const dishService = {
  getAll: (params) => api.get('/dishes', { params }),
  getById: (id) => api.get(`/dishes/${id}`),
  getByRestaurant: (restaurantId) => api.get(`/dishes/restaurant/${restaurantId}`),
  create: (formData) => api.post('/dishes', formData),
  update: (id, formData) => api.put(`/dishes/${id}`, formData),
  delete: (id) => api.delete(`/dishes/${id}`),
  toggleAvailability: (id) => api.put(`/dishes/${id}/toggle-availability`),
  setAvailability: (id, isAvailable) => api.patch(`/dishes/${id}/availability`, { isAvailable }),
};

export default dishService;
