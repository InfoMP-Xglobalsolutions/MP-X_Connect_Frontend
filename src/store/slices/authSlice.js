import { createSlice } from '@reduxjs/toolkit';

export const SUPER_ADMIN_USER = {
  id: 'admin_01',
  name: 'Super Administrator',
  email: 'admin@mpx.com',
  role: 'SUPER_ADMIN',
  avatar: '',
  title: 'Chief Executive & Super Administrator',
  department: 'Executive Administration',
  phone: '+1 (555) 019-9000',
  location: 'Global HQ',
  status: 'active',
  bio: 'Full master control over workforce, finance, client portfolios, security, and credentials provisioning.',
};


// Get logged-in user from browser storage
const getInitialUser = () => {
  try {
    const savedUser = sessionStorage.getItem('mpx_auth_user');

    if (savedUser) {
      return JSON.parse(savedUser);
    }

    return null;
  } catch (error) {
    console.error('Failed to load user:', error);
    return null;
  }
};


// Get JWT token from browser storage
const getInitialToken = () => {
  try {
    return sessionStorage.getItem('mpx_auth_token') || null;
  } catch (error) {
    console.error('Failed to load token:', error);
    return null;
  }
};


const initialUser = getInitialUser();
const initialToken = getInitialToken();


const initialState = {
  isAuthenticated: !!(initialToken && initialUser),

  user: initialUser,

  token: initialToken,

  loading: false,

  error: null,
};


const authSlice = createSlice({

  name: 'auth',

  initialState,

  reducers: {

    // =====================================================
    // LOGIN
    // =====================================================

    login: (state, action) => {

      const payload = action.payload;

      state.isAuthenticated = true;


      // Resolve avatar prioritizing new payload, followed by existing state user avatar
      const incomingAvatar =
        payload.avatar !== undefined && payload.avatar !== null && payload.avatar !== ''
          ? payload.avatar
          : (payload.profile_picture || payload.profilePicture || '');

      const resolvedAvatar =
        incomingAvatar ||
        state.user?.avatar ||
        state.user?.profile_picture ||
        (payload.role === 'SUPER_ADMIN' ? (SUPER_ADMIN_USER.avatar || '') : '');

      // Save user information
      state.user = {
        ...(payload.role === 'SUPER_ADMIN' ? SUPER_ADMIN_USER : {}),
        ...payload,
        avatar: resolvedAvatar,
        profile_picture: resolvedAvatar,
        role: payload.role || 'EMPLOYEE',
      };


      // IMPORTANT:
      // Backend returns "access_token"
      // We also support "token"

      state.token =
        payload.token ||
        payload.access_token ||
        null;


      state.error = null;


      // Save user and JWT in sessionStorage (per-tab session)

      try {

        sessionStorage.setItem(
          'mpx_auth_user',
          JSON.stringify(state.user)
        );


        if (state.token) {

          sessionStorage.setItem(
            'mpx_auth_token',
            state.token
          );

        } else {

          sessionStorage.removeItem(
            'mpx_auth_token'
          );

        }

      } catch (error) {

        console.error(
          'Failed to save login session:',
          error
        );

      }

    },


    // =====================================================
    // LOGOUT
    // =====================================================

    logout: (state) => {

      state.isAuthenticated = false;

      state.user = null;

      state.token = null;

      state.loading = false;

      state.error = null;


      try {

        sessionStorage.removeItem('mpx_auth_user');
        sessionStorage.removeItem('mpx_auth_token');
        localStorage.removeItem('mpx_auth_user');
        localStorage.removeItem('mpx_auth_token');

      } catch (error) {

        console.error(
          'Failed to clear session:',
          error
        );

      }

    },


    // =====================================================
    // SWITCH USER ROLE
    // =====================================================
    // NOTE:
    // This only changes frontend display.
    // It does NOT change the JWT/backend role.

    switchUserRole: (state, action) => {

      const targetRole = action.payload;


      if (!state.user) {
        return;
      }


      if (targetRole === 'SUPER_ADMIN') {

        state.user = {

          ...SUPER_ADMIN_USER,

          ...state.user,

          role: 'SUPER_ADMIN',

          title:
            'Chief Executive & Super Administrator',

        };

      } else {

        state.user = {

          ...state.user,

          role: 'EMPLOYEE',

          title:
            state.user.title || 'Staff Member',

        };

      }


      try {

        sessionStorage.setItem(
          'mpx_auth_user',
          JSON.stringify(state.user)
        );

      } catch (error) {

        console.error(
          'Failed to update session role:',
          error
        );

      }

    },


    // =====================================================
    // UPDATE USER PROFILE
    // =====================================================

    updateUserProfile: (state, action) => {

      if (!state.user) {
        return;
      }


      const updates = { ...action.payload };
      if (updates.profile_picture && !updates.avatar) {
        updates.avatar = updates.profile_picture;
      }
      if (updates.avatar && !updates.profile_picture) {
        updates.profile_picture = updates.avatar;
      }

      state.user = {
        ...state.user,
        ...updates,
      };


      try {

        sessionStorage.setItem(
          'mpx_auth_user',
          JSON.stringify(state.user)
        );

      } catch (error) {

        console.error(
          'Failed to update profile session:',
          error
        );

      }

    },


    // =====================================================
    // AUTH LOADING
    // =====================================================

    setAuthLoading: (state, action) => {

      state.loading = action.payload;

    },


    // =====================================================
    // AUTH ERROR
    // =====================================================

    setAuthError: (state, action) => {

      state.error = action.payload;

    },

  },

});


// =====================================================
// EXPORT ACTIONS
// =====================================================

export const {
  login,
  logout,
  switchUserRole,
  updateUserProfile,
  setAuthLoading,
  setAuthError,
} = authSlice.actions;


// =====================================================
// EXPORT REDUCER
// =====================================================

export default authSlice.reducer;