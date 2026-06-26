import { create } from 'zustand';
import api from '../services/api';

const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true, // true on first load while we check the session

  // Called on app mount to hydrate state from the existing cookie session
  checkAuth: async () => {
    try {
      const res = await api.get('/auth/me');
      set({ user: res.data.user, isAuthenticated: true, isLoading: false });
    } catch (err) {
      if (err.code === 'ERR_CANCELED' || err.name === 'CanceledError') return;
      if (err.response && (err.response.status === 401 || err.response.status === 403)) {
        set({ user: null, isAuthenticated: false, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    }
  },

  // Called after a successful login or register API response
  setUser: (user) => set({ user, isAuthenticated: true, isLoading: false }),

  // Called on logout button — hits the backend to clear the cookie, then resets state
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Even if the request fails, clear the local state
    }
    set({ user: null, isAuthenticated: false, isLoading: false });
  },
}));

export default useAuthStore;
