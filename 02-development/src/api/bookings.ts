/**
 * API для бронирований
 */

import { apiClient } from './client';
import type {
  CreateBookingRequest,
  CreateBookingResponse,
  Booking,
  BookingListResponse,
  BookingListParams,
} from './generated';

export const bookingsApi = {
  create(data: CreateBookingRequest, idempotencyKey: string): Promise<CreateBookingResponse> {
    return apiClient.request('/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
      idempotencyKey,
    });
  },

  list(params?: BookingListParams): Promise<BookingListResponse> {
    return apiClient.request('/bookings', {
      method: 'GET',
      params: params as Record<string, string | string[] | boolean | number | undefined>,
    });
  },

  getById(bookingId: string): Promise<Booking> {
    return apiClient.request(`/bookings/${bookingId}`, {
      method: 'GET',
    });
  },

  cancel(bookingId: string): Promise<Booking> {
    return apiClient.request(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    });
  },
};