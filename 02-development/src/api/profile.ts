/**
 * API для профиля и лояльности
 */

import { apiClient } from './client';
import type { ClientProfile, UpdateProfileRequest, Client } from './generated';

export const profileApi = {
  get(): Promise<ClientProfile> {
    return apiClient.request('/profile', {
      method: 'GET',
    });
  },

  update(data: UpdateProfileRequest): Promise<Client> {
    return apiClient.request('/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  },

  deleteAccount(): Promise<void> {
    return apiClient.request('/profile', {
      method: 'DELETE',
    });
  },

  requestPhoneChangeCode(newPhone: string): Promise<{ ttl_seconds: number; resend_after_seconds: number }> {
    return apiClient.request('/profile/phone/request-code', {
      method: 'POST',
      body: JSON.stringify({ new_phone: newPhone }),
    });
  },

  confirmPhoneChange(newPhone: string, code: string): Promise<Client> {
    return apiClient.request('/profile/phone/confirm', {
      method: 'POST',
      body: JSON.stringify({ new_phone: newPhone, code }),
    });
  },
};