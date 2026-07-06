import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { SlotListPage } from '@/pages/SlotList';
import { useSlotsStore } from '@/store/slotsStore';
import { useFavorites } from '@/hooks/useFavorites';

// Mock the stores and hooks
vi.mock('@/store/slotsStore');
vi.mock('@/hooks/useFavorites');

const mockSlots = [
  {
    id: 'slot-1',
    start_at: '2024-12-25T10:00:00',
    price: 1500,
    free_seats: 5,
    total_seats: 10,
    status: 'scheduled' as const,
    route: {
      type: 'novice' as const,
      duration_min: 15,
    },
    instructor: {
      name: 'Иван Петров',
    },
  },
  {
    id: 'slot-2',
    start_at: '2024-12-25T14:00:00',
    price: 2000,
    free_seats: 0,
    total_seats: 8,
    status: 'scheduled' as const,
    route: {
      type: 'experienced' as const,
      duration_min: 20,
    },
    instructor: {
      name: 'Мария Сидорова',
    },
  },
  {
    id: 'slot-3',
    start_at: '2024-12-26T11:00:00',
    price: 1500,
    free_seats: 3,
    total_seats: 10,
    status: 'cancelled' as const,
    route: {
      type: 'novice' as const,
      duration_min: 15,
    },
    instructor: {
      name: 'Иван Петров',
    },
  },
];

describe('SlotListPage - Интеграционные тесты фильтрации', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock useSlotsStore
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      slots: mockSlots,
      isLoading: false,
      error: null,
      filters: {
        routeType: [],
        onlyAvailable: false,
        searchQuery: undefined,
        showFavorites: false,
      },
      loadSlots: vi.fn(),
      setFilters: vi.fn(),
      clearFilters: vi.fn(),
      setSearchQuery: vi.fn(),
      clearSearchQuery: vi.fn(),
      clearError: vi.fn(),
    });
    
    // Mock useFavorites
    (useFavorites as ReturnType<typeof vi.fn>).mockReturnValue({
      favorites: [],
      isFavorite: vi.fn().mockReturnValue(false),
      toggleFavorite: vi.fn(),
      clearFavorites: vi.fn(),
      isLoaded: true,
    });
  });

  it('отображает все слоты когда нет фильтров', () => {
    render(<SlotListPage />);
    
    expect(screen.getByText('Иван Петров')).toBeInTheDocument();
    expect(screen.getByText('Мария Сидорова')).toBeInTheDocument();
  });

  it('фильтрует слоты по поисковому запросу (имя инструктора)', async () => {
    const mockSetSearchQuery = vi.fn();
    const mockLoadSlots = vi.fn();
    
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      setSearchQuery: mockSetSearchQuery,
      loadSlots: mockLoadSlots,
    });
    
    render(<SlotListPage />);
    
    const searchInput = screen.getByPlaceholderText('Поиск по инструктору или дате...');
    
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: 'Иван' } });
    });
    
    // Wait for debounce
    await waitFor(() => {
      expect(mockSetSearchQuery).toHaveBeenCalledWith('Иван');
    }, { timeout: 1000 });
  });

  it('фильтрует слоты по избранному', () => {
    const mockSetFilters = vi.fn();
    
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      setFilters: mockSetFilters,
      filters: {
        ...useSlotsStore().filters,
        showFavorites: true,
      },
    });
    
    (useFavorites as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useFavorites(),
      favorites: ['slot-1'],
      isFavorite: (id: string) => id === 'slot-1',
    });
    
    render(<SlotListPage />);
    
    // Click on "Избранное" tab
    const favoritesTab = screen.getByText('❤️ Избранное');
    fireEvent.click(favoritesTab);
    
    expect(mockSetFilters).toHaveBeenCalledWith({ showFavorites: true });
  });

  it('отображает сообщение когда нет результатов поиска', () => {
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      slots: [],
      filters: {
        ...useSlotsStore().filters,
        searchQuery: 'Несуществующий инструктор',
      },
    });
    
    render(<SlotListPage />);
    
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
    expect(screen.getByText('Попробуйте изменить поисковый запрос')).toBeInTheDocument();
  });

  it('отображает сообщение когда нет доступных заездов', () => {
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      slots: [],
      isLoading: false,
      error: null,
    });
    
    render(<SlotListPage />);
    
    expect(screen.getByText('Нет доступных заездов')).toBeInTheDocument();
  });

  it('отображает состояние загрузки', () => {
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      isLoading: true,
    });
    
    render(<SlotListPage />);
    
    // Should show skeletons
    const skeletons = screen.getAllByTestId('slot-skeleton');
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it('отображает состояние ошибки', () => {
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      isLoading: false,
      error: 'Ошибка загрузки',
    });
    
    render(<SlotListPage />);
    
    expect(screen.getByText('Ошибка загрузки')).toBeInTheDocument();
  });

  it('открывает фильтры при клике на кнопку фильтра', () => {
    render(<SlotListPage />);
    
    const filterButton = screen.getByText('Фильтр');
    fireEvent.click(filterButton);
    
    // BottomSheet should be visible with filter options
    expect(screen.getByText('Фильтры')).toBeInTheDocument();
    expect(screen.getByText('Тип трассы')).toBeInTheDocument();
  });

  it('переключает тип трассы в фильтрах', () => {
    const mockSetFilters = vi.fn();
    
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      setFilters: mockSetFilters,
      filters: {
        ...useSlotsStore().filters,
        routeType: [],
      },
    });
    
    render(<SlotListPage />);
    
    // Open filters
    const filterButton = screen.getByText('Фильтр');
    fireEvent.click(filterButton);
    
    // Click on "Новичковая" filter
    const noviceButton = screen.getByText('Новичковая');
    fireEvent.click(noviceButton);
    
    expect(mockSetFilters).toHaveBeenCalledWith({
      routeType: ['novice'],
    });
  });

  it('отображает отменённые слоты с бейджем', () => {
    render(<SlotListPage />);
    
    // slot-3 is cancelled
    const cancelledBadges = screen.getAllByText('Отменён');
    expect(cancelledBadges.length).toBeGreaterThan(0);
  });

  it('отображает слоты без мест с бейджем', () => {
    render(<SlotListPage />);
    
    // slot-2 has no free seats
    const fullBadges = screen.getAllByText('Мест нет');
    expect(fullBadges.length).toBeGreaterThan(0);
  });

  it('отображает цену за место', () => {
    render(<SlotListPage />);
    
    expect(screen.getByText('1 500 ₽ / место')).toBeInTheDocument();
    expect(screen.getByText('2 000 ₽ / место')).toBeInTheDocument();
  });

  it('отображает количество свободных мест', () => {
    render(<SlotListPage />);
    
    expect(screen.getByText('👤 Иван Петров')).toBeInTheDocument();
    expect(screen.getByText('🕐 5/10 мест')).toBeInTheDocument();
  });

  it('переключает избранное при клике на сердечко', () => {
    const mockToggleFavorite = vi.fn();
    
    (useFavorites as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useFavorites(),
      toggleFavorite: mockToggleFavorite,
      isFavorite: vi.fn().mockReturnValue(false),
    });
    
    render(<SlotListPage />);
    
    // Find favorite buttons (there should be one for each slot)
    const favoriteButtons = screen.getAllByRole('button', { name: /🤍|❤️/ });
    expect(favoriteButtons.length).toBeGreaterThan(0);
    
    // Click the first one
    fireEvent.click(favoriteButtons[0]);
    
    expect(mockToggleFavorite).toHaveBeenCalled();
  });

  it('навигирует на страницу бронирования при клике на слот', () => {
    const mockNavigate = vi.fn();
    vi.mock('react-router-dom', () => ({
      useNavigate: () => mockNavigate,
    }));
    
    render(<SlotListPage />);
    
    // Click on a slot card
    const slotCards = screen.getAllByRole('button', { name: /Иван Петров|Мария Сидорова/ });
    fireEvent.click(slotCards[0]);
    
    expect(mockNavigate).toHaveBeenCalledWith('/booking/slot-1');
  });

  it('ищет слоты по точному дню месяца', async () => {
    const mockSetSearchQuery = vi.fn();
    const mockLoadSlots = vi.fn();
    
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      setSearchQuery: mockSetSearchQuery,
      loadSlots: mockLoadSlots,
    });
    
    render(<SlotListPage />);
    
    const searchInput = screen.getByPlaceholderText('Поиск по инструктору или дате...');
    
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: '25' } });
    });
    
    // Wait for debounce
    await waitFor(() => {
      expect(mockSetSearchQuery).toHaveBeenCalledWith('25');
    }, { timeout: 1000 });
  });

  it('ищет слоты по месяцу', async () => {
    const mockSetSearchQuery = vi.fn();
    const mockLoadSlots = vi.fn();
    
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      setSearchQuery: mockSetSearchQuery,
      loadSlots: mockLoadSlots,
    });
    
    render(<SlotListPage />);
    
    const searchInput = screen.getByPlaceholderText('Поиск по инструктору или дате...');
    
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: '12' } });
    });
    
    // Wait for debounce
    await waitFor(() => {
      expect(mockSetSearchQuery).toHaveBeenCalledWith('12');
    }, { timeout: 1000 });
  });

  it('ищет слоты по году', async () => {
    const mockSetSearchQuery = vi.fn();
    const mockLoadSlots = vi.fn();
    
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      setSearchQuery: mockSetSearchQuery,
      loadSlots: mockLoadSlots,
    });
    
    render(<SlotListPage />);
    
    const searchInput = screen.getByPlaceholderText('Поиск по инструктору или дате...');
    
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: '2024' } });
    });
    
    // Wait for debounce
    await waitFor(() => {
      expect(mockSetSearchQuery).toHaveBeenCalledWith('2024');
    }, { timeout: 1000 });
  });

  it('фильтрует слоты по имени инструктора', async () => {
    const mockSetSearchQuery = vi.fn();
    const mockLoadSlots = vi.fn();
    
    (useSlotsStore as ReturnType<typeof vi.fn>).mockReturnValue({
      ...useSlotsStore(),
      setSearchQuery: mockSetSearchQuery,
      loadSlots: mockLoadSlots,
    });
    
    render(<SlotListPage />);
    
    const searchInput = screen.getByPlaceholderText('Поиск по инструктору или дате...');
    
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: 'Иван' } });
    });
    
    // Wait for debounce
    await waitFor(() => {
      expect(mockSetSearchQuery).toHaveBeenCalledWith('Иван');
    }, { timeout: 1000 });
  });
});
