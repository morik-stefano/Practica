/**
 * Состояние слотов (заездов) и фильтров
 */

import { create } from 'zustand';
import { slotsApi } from '@/api/slots';
import type { SlotSummary, RouteType } from '@/api/generated';

interface SlotFilters {
  routeType: RouteType[];
  onlyAvailable: boolean;
  dateFrom?: string;
  dateTo?: string;
}

interface SlotsState {
  slots: SlotSummary[];
  isLoading: boolean;
  error: string | null;
  filters: SlotFilters;

  loadSlots: () => Promise<void>;
  setFilters: (filters: Partial<SlotFilters>) => void;
  clearFilters: () => void;
  clearError: () => void;
}

const defaultFilters: SlotFilters = {
  routeType: [],
  onlyAvailable: false,
};

export const useSlotsStore = create<SlotsState>((set, get) => ({
  slots: [],
  isLoading: false,
  error: null,
  filters: { ...defaultFilters },

  loadSlots: async () => {
    set({ isLoading: true, error: null });
    try {
      const { filters } = get();
      const params: Record<string, string | string[] | boolean | number | undefined> = {};

      if (filters.routeType.length > 0) {
        params.route_type = filters.routeType;
      }
      if (filters.onlyAvailable) {
        params.only_available = true;
      }
      if (filters.dateFrom) {
        params.date_from = filters.dateFrom;
      }
      if (filters.dateTo) {
        params.date_to = filters.dateTo;
      }

      const response = await slotsApi.list(params);
      set({ slots: response.items, isLoading: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка загрузки расписания';
      set({ isLoading: false, error: message });
    }
  },

  setFilters: (partial: Partial<SlotFilters>) => {
    set((state) => ({
      filters: { ...state.filters, ...partial },
    }));
  },

  clearFilters: () => {
    set({ filters: { ...defaultFilters } });
  },

  clearError: () => set({ error: null }),
}));