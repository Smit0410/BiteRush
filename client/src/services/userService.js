import api from './api';

const userService = {
  getAll: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  block: (id) => api.put(`/users/${id}/block`),
  unblock: (id) => api.put(`/users/${id}/unblock`),
  getAddresses: () => api.get('/users/addresses'),
  addAddress: (data) => api.post('/users/addresses', data),
  updateAddress: (id, data) => api.put(`/users/addresses/${id}`, data),
  deleteAddress: (id) => api.delete(`/users/addresses/${id}`),
  getFavourites: () => api.get('/users/favourites'),
  addFavourite: (restaurantId) => api.post(`/users/favourites/${restaurantId}`),
  removeFavourite: (restaurantId) => api.delete(`/users/favourites/${restaurantId}`),
};

export default userService;
