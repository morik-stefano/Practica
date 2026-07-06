/**
 * Состояние бронирований
 */

import { create } from 'zustand';
import { bookingsApi } from '@/api/bookings';
import type { BookingSummary, BookingStatus, CreateBookingRequest, CreateBookingResponse } from '@/api/generated';
import { ApiRequestError } from '@/api/client';

interface BookingsState {
  bookings: BookingSummary[];
  currentBooking: CreateBookingResponse | null;
  isLoading: boolean;
  isCreating: boolean;
  isCancelling: boolean;
  error: string | null;

  loadBookings: (status?: BookingStatus[]) => Promise<void>;
  createBooking: (data: CreateBookingRequest, idempotencyKey: string) => Promise<CreateBookingResponse>;
  cancelBooking: (bookingId: string) => Promise<void>;
  clearCurrentBooking: () => void;
  clearError: () => void;
}

export const useBookingsStore = create<BookingsState>((set) => ({
  bookings: [],
  currentBooking: null,
  isLoading: false,
  isCreating: false,
  isCancelling: false,
  error: null,

  loadBookings: async (status?: BookingStatus[]) => {
    set({ isLoading: true, error: null });
    try {
      const response = await bookingsApi.list(
        status ? { status } : undefined,
      );
      set({ bookings: response.items, isLoading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка загрузки броней';
      set({ isLoading: false, error: message });
    }
  },

  createBooking: async (data: CreateBookingRequest, idempotencyKey: string) => {
    set({ isCreating: true, error: null });
    try {
      const response = await bookingsApi.create(data, idempotencyKey);
      set((state) => ({
        bookings: [
          {
            id: response.id,
            slot_id: response.slot_id,
            seats_count: response.seats_count,
            status: response.status,
            price_total: response.price_total,
            created_at: response.created_at,
            slot: response.slot,
          },
          ...state.bookings,
        ],
        currentBooking: response,
        isCreating: false,
      }));
      return response;
    } catch (err: unknown) {
      let message = 'Ошибка бронирования';
      if (err instanceof ApiRequestError) {
        const messages: Record<string, string> = {
          slot_full: 'Свободных мест больше нет.',
          double_booking: 'Вы уже записаны на этот заезд.',
          slot_cancelled: 'Слот отменён. Запись невозможна.',
          slot_started: 'Заезд уже начался.',
        };
        message = messages[err.code] ?? err.message;
      }
      set({ isCreating: false, error: message });
      throw err;
    }
  },

  cancelBooking: async (bookingId: string) => {
    set({ isCancelling: true, error: null });
    try {
      await bookingsApi.cancel(bookingId);
      set((state) => ({
        bookings: state.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: 'cancelled' as BookingStatus } : b,
        ),
        isCancelling: false,
      }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка отмены';
      set({ isCancelling: false, error: message });
      throw err;
    }
  },

  clearCurrentBooking: () => set({ currentBooking: null }),
  clearError: () => set({ error: null }),
}));