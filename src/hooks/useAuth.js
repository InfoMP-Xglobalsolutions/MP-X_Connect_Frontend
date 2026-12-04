import { useSelector, useDispatch } from 'react-redux';
import { login, logout, updateUserProfile } from '../store/slices/authSlice';

export const useAuth = () => {
  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);

  return {
    ...authState,
    login: (credentials) => dispatch(login(credentials)),
    logout: () => dispatch(logout()),
    updateProfile: (profile) => dispatch(updateUserProfile(profile)),
  };
};
