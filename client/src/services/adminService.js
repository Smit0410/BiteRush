import api from './api';

const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getActivities: () => api.get('/admin/activities'),
};

export default adminService;
