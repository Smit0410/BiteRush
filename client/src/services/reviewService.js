import api from './api';

const reviewService = {
  create: (data) => api.post('/reviews', data),
  getByRestaurant: (restaurantId, params) => api.get(`/reviews/restaurant/${restaurantId}`, { params }),
  getMy: () => api.get('/reviews/my'),
  update: (id, data) => api.put(`/reviews/${id}`, data),
  delete: (id) => api.delete(`/reviews/${id}`),
};

export default reviewService;
