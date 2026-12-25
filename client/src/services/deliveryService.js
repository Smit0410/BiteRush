import api from './api';

const deliveryService = {
  register: (data) => api.post('/delivery/register', data),
  getProfile: () => api.get('/delivery/profile'),
  updateProfile: (data) => api.put('/delivery/profile', data),
  uploadDocument: (type, file) => {
    const formData = new FormData();
    formData.append('type', type);
    formData.append('file', file);
    return api.post('/delivery/documents', formData);
  },
  submitVerification: () => api.post('/delivery/verification/submit'),
  toggleOnline: () => api.put('/delivery/toggle-online'),
  getAssigned: () => api.get('/delivery/assigned'),
  accept: (orderId) => api.put(`/delivery/orders/${orderId}/accept`),
  updateStatus: (orderId, status) => api.put(`/delivery/orders/${orderId}/status`, { status }),
  getHistory: (params) => api.get('/delivery/history', { params }),
  getEarnings: () => api.get('/delivery/earnings'),
  getAll: (params) => api.get('/delivery/all', { params }),
  getById: (id) => api.get(`/delivery/${id}`),
  getDocumentBlob: (id, docType) =>
    api.get(`/delivery/${id}/documents/${docType}`, { responseType: 'blob' }),
  updateVerification: (id, data) => api.patch(`/delivery/${id}/verification`, data),
  approve: (id) => api.put(`/delivery/${id}/approve`),
};

export default deliveryService;
