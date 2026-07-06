import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useFavorites } from '@/hooks/useFavorites';
import { getItem, setItem } from '@/utils/storage';

// Mock the storage module
vi.mock('@/utils/storage', () => ({
  getItem: vi.fn(),
  setItem: vi.fn(),
}));

describe('useFavorites', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getItem as ReturnType<typeof vi.fn>).mockReturnValue(null);
  });

  it('инициализируется с пустым списком избранного', () => {
    const { result } = renderHook(() => useFavorites());
    
    expect(result.current.favorites).toEqual([]);
    expect(result.current.isLoaded).toBe(false);
  });

  it('загружает избранное из localStorage при монтировании', () => {
    (getItem as ReturnType<typeof vi.fn>).mockReturnValue(['slot-1', 'slot-2', 'slot-3']);
    
    const { result } = renderHook(() => useFavorites());
    
    // Initially not loaded
    expect(result.current.isLoaded).toBe(false);
    
    // After useEffect runs
    expect(result.current.favorites).toEqual(['slot-1', 'slot-2', 'slot-3']);
    expect(result.current.isLoaded).toBe(true);
  });

  it('переключает статус избранного для слота', () => {
    const { result } = renderHook(() => useFavorites());
    
    // Wait for initial load
    expect(result.current.isLoaded).toBe(true);
    
    // Add to favorites
    act(() => {
      result.current.toggleFavorite('slot-1');
    });
    
    expect(result.current.favorites).toContain('slot-1');
    expect(result.current.isFavorite('slot-1')).toBe(true);
    
    // Remove from favorites
    act(() => {
      result.current.toggleFavorite('slot-1');
    });
    
    expect(result.current.favorites).not.toContain('slot-1');
    expect(result.current.isFavorite('slot-1')).toBe(false);
  });

  it('сохраняет избранное в localStorage при изменении', () => {
    const { result } = renderHook(() => useFavorites());
    
    expect(result.current.isLoaded).toBe(true);
    
    act(() => {
      result.current.toggleFavorite('slot-1');
    });
    
    expect(setItem).toHaveBeenCalledWith('favoriteSlots', ['slot-1']);
  });

  it('не сохраняет в localStorage до завершения загрузки', () => {
    (getItem as ReturnType<typeof vi.fn>).mockReturnValue(null);
    
    const { result } = renderHook(() => useFavorites());
    
    // Immediately toggle before load completes
    act(() => {
      result.current.toggleFavorite('slot-1');
    });
    
    // Should not call setItem yet
    expect(setItem).not.toHaveBeenCalled();
  });

  it('очищает все избранное', () => {
    (getItem as ReturnType<typeof vi.fn>).mockReturnValue(['slot-1', 'slot-2']);
    
    const { result } = renderHook(() => useFavorites());
    
    expect(result.current.isLoaded).toBe(true);
    expect(result.current.favorites.length).toBe(2);
    
    act(() => {
      result.current.clearFavorites();
    });
    
    expect(result.current.favorites).toEqual([]);
    expect(result.current.isFavorite('slot-1')).toBe(false);
    expect(result.current.isFavorite('slot-2')).toBe(false);
  });

  it('обрабатывает повреждённые данные в localStorage', () => {
    (getItem as ReturnType<typeof vi.fn>).mockReturnValue('invalid-data');
    
    const { result } = renderHook(() => useFavorites());
    
    // Should not throw, just log error
    expect(result.current.isLoaded).toBe(true);
    expect(result.current.favorites).toEqual([]);
  });

  it('работает с несколькими слотами', () => {
    const { result } = renderHook(() => useFavorites());
    
    expect(result.current.isLoaded).toBe(true);
    
    act(() => {
      result.current.toggleFavorite('slot-1');
      result.current.toggleFavorite('slot-2');
      result.current.toggleFavorite('slot-3');
    });
    
    expect(result.current.favorites).toHaveLength(3);
    expect(result.current.isFavorite('slot-1')).toBe(true);
    expect(result.current.isFavorite('slot-2')).toBe(true);
    expect(result.current.isFavorite('slot-3')).toBe(true);
    
    // Remove one
    act(() => {
      result.current.toggleFavorite('slot-2');
    });
    
    expect(result.current.favorites).toHaveLength(2);
    expect(result.current.isFavorite('slot-2')).toBe(false);
  });
});