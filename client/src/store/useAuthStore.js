import { create } from 'zustand';

const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  token: null,

  setUser: (user, token) => set({ user, isAuthenticated: true, token }),

  logout: () => set({ user: null, isAuthenticated: false, token: null }),
}));

export default useAuthStore;
