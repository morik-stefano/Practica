/**
 * API для слотов (заездов)
 */

import { apiClient } from './client';
import type { Slot, SlotListResponse, SlotListParams } from './generated';

export const slotsApi = {
  list(params?: SlotListParams): Promise<SlotListResponse> {
    return apiClient.request('/slots', {
      method: 'GET',
      params: params as Record<string, string | string[] | boolean | number | undefined>,
    });
  },

  getById(slotId: string): Promise<Slot> {
    return apiClient.request(`/slots/${slotId}`, {
      method: 'GET',
    });
  },
};