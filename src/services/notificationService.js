import api from './api';

export const notificationService = {
  getNotifications: async (role = '', user = '') => {
    const params = new URLSearchParams();
    if (role) params.append('role', role);
    if (user) params.append('user', user);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return await api.get(`/api/notifications${queryString}`);
  },
  createNotification: async (data) => {
    return await api.post('/api/notifications', data);
  },
  markAsRead: async (id, user = '') => {
    let u = user;
    if (!u) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('mpx_auth_user') || '{}');
        u = saved?.email || saved?.username || saved?.name || '';
      } catch (e) {}
    }
    const params = new URLSearchParams();
    if (u) params.append('user', u);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return await api.patch(`/api/notifications/${id}/read${queryString}`);
  },
  markAllAsRead: async (user = '', role = '') => {
    let u = user;
    let r = role;
    if (!u || !r) {
      try {
        const saved = JSON.parse(sessionStorage.getItem('mpx_auth_user') || '{}');
        if (!u) u = saved?.email || saved?.username || saved?.name || '';
        if (!r) r = saved?.role || '';
      } catch (e) {}
    }
    const params = new URLSearchParams();
    if (u) params.append('user', u);
    if (r) params.append('role', r);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    return await api.post(`/api/notifications/mark-all-read${queryString}`);
  },
  toggleSaveNotification: async (id) => {
    return await api.patch(`/api/notifications/${id}/save`);
  },
  deleteNotification: async (id) => {
    return await api.delete(`/api/notifications/${id}`);
  },
  clearAllNotifications: async () => {
    return await api.delete('/api/notifications');
  }
};

export default notificationService;
