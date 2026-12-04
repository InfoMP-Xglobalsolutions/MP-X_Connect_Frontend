import api from './api';

export const authService = {
  login: async (credentials) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          user: {
            id: 'usr_01',
            name: credentials.name || 'User',
            email: credentials.email,
            role: 'SUPER_ADMIN',
          },
          token: 'jwt-auth-session-token',
        });
      }, 400);
    });
  },

  logout: async () => {
    return Promise.resolve({ success: true });
  },

  getCurrentUser: async () => {
    return Promise.resolve(null);
  },

  requestPasswordReset: async (email) => {
    return Promise.resolve({ success: true, message: `Reset link dispatched to ${email}` });
  },
};

export default authService;
