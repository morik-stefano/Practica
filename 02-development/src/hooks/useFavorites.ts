/**
 * Хук для управления избранными слотами
 * Сохраняет избранное в localStorage
 */

import { useState, useEffect, useCallback } from 'react';
import { getItem, setItem } from '@/utils/storage';

const FAVORITES_KEY = 'favoriteSlots';

export const useFavorites = () => {
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isLoaded, setIsLoaded] = useState(false);

  // Загрузка из localStorage при монтировании
  useEffect(() => {
    const stored = getItem<string[]>(FAVORITES_KEY);
    if (stored && Array.isArray(stored)) {
      try {
        setFavorites(new Set(stored));
      } catch (error) {
        console.error('Ошибка загрузки избранного:', error);
      }
    }
    setIsLoaded(true);
  }, []);

  // Сохранение в localStorage при изменении
  useEffect(() => {
    if (isLoaded) {
      const array = Array.from(favorites);
      setItem(FAVORITES_KEY, array);
    }
  }, [favorites, isLoaded]);

  const toggleFavorite = useCallback((slotId: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(slotId)) {
        next.delete(slotId);
      } else {
        next.add(slotId);
      }
      return next;
    });
  }, []);

  const isFavorite = useCallback((slotId: string) => favorites.has(slotId), [favorites]);

  const clearFavorites = useCallback(() => {
    setFavorites(new Set());
  }, []);

  return {
    favorites: Array.from(favorites),
    toggleFavorite,
    isFavorite,
    clearFavorites,
    isLoaded,
  };
};