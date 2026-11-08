import { create } from 'zustand';
import { api, setAccessToken } from '@/lib/api';
import { disconnectSocket } from '@/lib/socket';
import { queryClient } from '@/lib/queryClient';
import type { User } from '@/types';

type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'guest';

interface AuthState {
  user: User | null;
  status: AuthStatus;
  error: string | null;
  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (input: { name: string; email: string; password: string; title?: string }) => Promise<User>;
  logout: () => Promise<void>;
  sessionExpired: () => void;
  setUser: (user: User) => void;
  clearError: () => void;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  status: 'idle',
  error: null,

  bootstrap: async () => {
    if (get().status === 'loading' || get().status === 'authenticated') return;
    set({ status: 'loading', error: null });
    try {
      const session = await api.auth.refresh();
      if (!session) {
        setAccessToken(null);
        set({ user: null, status: 'guest' });
        return;
      }
      setAccessToken(session.accessToken);
      set({ user: session.user, status: 'authenticated' });
    } catch {
      setAccessToken(null);
      set({ user: null, status: 'guest' });
    }
  },

  login: async (email, password) => {
    set({ status: 'loading', error: null });
    try {
      const session = await api.auth.login(email, password);
      setAccessToken(session.accessToken);
      queryClient.clear();
      set({ user: session.user, status: 'authenticated' });
      return session.user;
    } catch (error) {
      set({ user: null, status: 'guest', error: errorMessage(error) });
      throw error;
    }
  },

  register: async (input) => {
    set({ status: 'loading', error: null });
    try {
      const session = await api.auth.register(input);
      setAccessToken(session.accessToken);
      queryClient.clear();
      set({ user: session.user, status: 'authenticated' });
      return session.user;
    } catch (error) {
      set({ user: null, status: 'guest', error: errorMessage(error) });
      throw error;
    }
  },

  logout: async () => {
    try {
      await api.auth.logout();
    } catch {
      // The local session should always be cleared, even if the API call fails.
    }
    setAccessToken(null);
    disconnectSocket();
    queryClient.clear();
    set({ user: null, status: 'guest', error: null });
  },

  sessionExpired: () => {
    setAccessToken(null);
    disconnectSocket();
    queryClient.clear();
    set({ user: null, status: 'guest', error: 'Your session expired. Please sign in again.' });
  },

  setUser: (user) => set({ user }),
  clearError: () => set({ error: null }),
}));
