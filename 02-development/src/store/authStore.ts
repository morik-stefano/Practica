/**
 * Состояние аутентификации
 */

import { create } from 'zustand';
import { authApi } from '@/api/auth';
import { profileApi } from '@/api/profile';
import { getItem, setItem, removeItem } from '@/utils/storage';
import { AUTH_TOKEN_KEY, AUTH_REFRESH_KEY } from '@/utils/constants';
import type { VerifyCodeResponse, ClientProfile } from '@/api/generated';

interface AuthState {
  isAuthenticated: boolean;
  isNewUser: boolean;
  profile: ClientProfile | null;
  isLoading: boolean;
  error: string | null;

  requestCode: (phone: string) => Promise<{ ttl: number; resendAfter: number }>;
  verifyCode: (phone: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  loadProfile: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: !!getItem<string>(AUTH_TOKEN_KEY),
  isNewUser: false,
  profile: null,
  isLoading: false,
  error: null,

  requestCode: async (phone: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.requestCode({ phone });
      set({ isLoading: false });
      return { ttl: response.ttl_seconds, resendAfter: response.resend_after_seconds };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка отправки кода';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  verifyCode: async (phone: string, code: string) => {
    set({ isLoading: true, error: null });
    try {
      const response: VerifyCodeResponse = await authApi.verifyCode({ phone, code });
      setItem(AUTH_TOKEN_KEY, response.tokens.access_token);
      setItem(AUTH_REFRESH_KEY, response.tokens.refresh_token);
      set({
        isAuthenticated: true,
        isNewUser: response.is_new,
        isLoading: false,
        profile: {
          ...response.client,
          loyalty_status: 'novice',
          trips_count: 0,
          points: 0,
        },
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Неверный код';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // Игнорируем ошибки при logout
    }
    removeItem(AUTH_TOKEN_KEY);
    removeItem(AUTH_REFRESH_KEY);
    set({
      isAuthenticated: false,
      isNewUser: false,
      profile: null,
      error: null,
    });
  },

  loadProfile: async () => {
    set({ isLoading: true, error: null });
    try {
      const profile = await profileApi.get();
      set({ profile, isLoading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка загрузки профиля';
      set({ isLoading: false, error: message });
    }
  },

  clearError: () => set({ error: null }),
}));