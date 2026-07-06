/**
 * API для аутентификации
 */

import { apiClient } from './client';
import type {
  RequestCodeRequest,
  RequestCodeResponse,
  VerifyCodeRequest,
  VerifyCodeResponse,
  TokenPair,
  RefreshTokenRequest,
  PushTokenRequest,
} from './generated';

export const authApi = {
  requestCode(data: RequestCodeRequest): Promise<RequestCodeResponse> {
    return apiClient.request('/auth/request-code', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  verifyCode(data: VerifyCodeRequest): Promise<VerifyCodeResponse> {
    return apiClient.request('/auth/verify-code', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  refreshToken(data: RefreshTokenRequest): Promise<TokenPair> {
    return apiClient.request('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  logout(): Promise<void> {
    return apiClient.request('/auth/logout', {
      method: 'POST',
    });
  },

  registerPushToken(data: PushTokenRequest): Promise<void> {
    return apiClient.request('/auth/push-tokens', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  deletePushToken(data: PushTokenRequest): Promise<void> {
    return apiClient.request('/auth/push-tokens', {
      method: 'DELETE',
      body: JSON.stringify(data),
    });
  },
};