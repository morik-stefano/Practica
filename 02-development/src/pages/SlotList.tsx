import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSlotsStore } from '@/store/slotsStore';
import { useFavorites } from '@/hooks/useFavorites';
import { Header } from '@/components/common/Header';
import { SlotCardSkeleton } from '@/components/common/Skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { BottomSheet } from '@/components/common/BottomSheet';
import { BottomCTA } from '@/components/common/BottomCTA';
import { formatDateTime, formatPrice, getRouteTypeLabel, formatDuration } from '@/utils/format';
import type { SlotSummary } from '@/api/generated';
import styles from './SlotList.module.css';

export const SlotListPage: React.FC = () => {
  const navigate = useNavigate();
  const { slots, isLoading, error, filters, loadSlots, setFilters, clearFilters, setSearchQuery, clearSearchQuery } = useSlotsStore();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [showFilters, setShowFilters] = useState(false);
  const [searchInput, setSearchInput] = useState(filters.searchQuery || '');

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.searchQuery) {
        setSearchQuery(searchInput);
        loadSlots();
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, filters.searchQuery, setSearchQuery, loadSlots]);

  const handleSlotClick = (slot: SlotSummary) => {
    navigate(`/booking/${slot.id}`);
  };

  const filteredSlots = slots.filter((slot) => {
    // Фильтр по избранному
    if (filters.showFavorites && !isFavorite(slot.id)) {
      return false;
    }

    // Фильтр по поисковому запросу
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();

      if (slot.instructor.name.toLowerCase().includes(query)) {
        return true;
      }

      const slotDate = new Date(slot.start_at);
      const day = String(slotDate.getDate()).padStart(2, '0');
      const month = String(slotDate.getMonth() + 1).padStart(2, '0');
      const year = slotDate.getFullYear();

      const dateFormats = [
        `${day}.${month}.${year}`,
        `${day}.${month}`,
      ];

      if (dateFormats.some((format) => format.includes(query))) {
        return true;
      }

      return false;
    }

    return true;
  });

  const toggleRouteType = (type: 'novice' | 'experienced') => {
    const current = filters.routeType;
    if (current.includes(type)) {
      setFilters({ routeType: current.filter((t) => t !== type) });
    } else {
      setFilters({ routeType: [...current, type] });
    }
  };

  const handleApplyFilters = () => {
    setShowFilters(false);
    loadSlots();
  };

  const handleClearFilters = () => {
    clearFilters();
    clearSearchQuery();
    setSearchInput('');
    setShowFilters(false);
    setFilters({ showFavorites: false });
    loadSlots();
  };

  const handleClearSearch = () => {
    setSearchInput('');
    clearSearchQuery();
    loadSlots();
  };

  return (
    <div className={styles.page}>
      <Header
        title="Расписание"
        rightAction={
          <button className={styles.filterButton} onClick={() => setShowFilters(true)}>
            Фильтр
          </button>
        }
      />

      <div className={styles.searchContainer}>
        <div className={styles.searchInputWrapper}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Поиск по инструктору или дате..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          {searchInput && (
            <button className={styles.clearButton} onClick={handleClearSearch}>
              ✕
            </button>
          )}
        </div>
      </div>

      <div className={styles.viewTabs}>
        <button
          className={`${styles.viewTab} ${!filters.showFavorites ? styles.viewTabActive : ''}`}
          onClick={() => setFilters({ showFavorites: false })}
        >
          Все заезды
        </button>
        <button
          className={`${styles.viewTab} ${filters.showFavorites ? styles.viewTabActive : ''}`}
          onClick={() => setFilters({ showFavorites: true })}
        >
          ❤️ Избранное
        </button>
      </div>

      <div className={styles.content}>
        {isLoading && (
          <div className={styles.skeletonList}>
            {[...Array(5)].map((_, i) => (
              <SlotCardSkeleton key={i} />
            ))}
          </div>
        )}

        {error && !isLoading && (
          <ErrorState message={error} onRetry={loadSlots} />
        )}

        {!isLoading && !error && slots.length === 0 && (
          <EmptyState
            title="Нет доступных заездов"
            description="Пока нет расписания на ближайшие дни. Попробуйте изменить фильтры или загляните позже."
            actionLabel="Обновить"
            onAction={loadSlots}
          />
        )}

        {!isLoading && !error && slots.length > 0 && filteredSlots.length === 0 && (
          <EmptyState
            title="Ничего не найдено"
            description="Попробуйте изменить поисковый запрос"
            actionLabel="Очистить поиск"
            onAction={handleClearSearch}
          />
        )}

        {!isLoading && !error && filteredSlots.length > 0 && (
          <div className={styles.slotList}>
            {filteredSlots.map((slot) => (
              <button
                key={slot.id}
                className={styles.slotCard}
                onClick={() => handleSlotClick(slot)}
              >
                <button
                  className={`${styles.favoriteButton} ${isFavorite(slot.id) ? styles.favoriteActive : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(slot.id);
                  }}
                >
                  {isFavorite(slot.id) ? '❤️' : '🤍'}
                </button>

                <div className={styles.slotHeader}>
                  <span className={styles.slotDate}>{formatDateTime(slot.start_at)}</span>
                  {slot.status === 'cancelled' && (
                    <span className={styles.badgeCancelled}>Отменён</span>
                  )}
                  {slot.free_seats === 0 && slot.status !== 'cancelled' && (
                    <span className={styles.badgeFull}>Мест нет</span>
                  )}
                </div>

                <div className={styles.slotInfo}>
                  <span className={styles.routeType}>
                    {getRouteTypeLabel(slot.route.type)}
                  </span>
                  <span className={styles.separator}>·</span>
                  <span>{formatDuration(slot.route.duration_min)}</span>
                </div>

                <div className={styles.slotMeta}>
                  <span>👤 {slot.instructor.name}</span>
                  <span>🕐 {slot.free_seats}/{slot.total_seats} мест</span>
                </div>

                <div className={styles.slotFooter}>
                  <span className={styles.price}>{formatPrice(slot.price)} / место</span>
                  {slot.free_seats > 0 && slot.status !== 'cancelled' && (
                    <span className={styles.freeBadge}>
                      Свободно: {slot.free_seats}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <BottomSheet isOpen={showFilters} onClose={() => setShowFilters(false)}>
        <h3 className={styles.filterTitle}>Фильтры</h3>

        <div className={styles.filterSection}>
          <p className={styles.filterLabel}>Тип трассы</p>
          <div className={styles.filterOptions}>
            <button
              className={`${styles.filterChip} ${filters.routeType.includes('novice') ? styles.chipActive : ''}`}
              onClick={() => toggleRouteType('novice')}
            >
              Новичковая
            </button>
            <button
              className={`${styles.filterChip} ${filters.routeType.includes('experienced') ? styles.chipActive : ''}`}
              onClick={() => toggleRouteType('experienced')}
            >
              Опытная
            </button>
          </div>
        </div>

        <div className={styles.filterSection}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={filters.onlyAvailable}
              onChange={(e) => setFilters({ onlyAvailable: e.target.checked })}
              className={styles.checkbox}
            />
            Только со свободными местами
          </label>
        </div>

        <div className={styles.filterActions}>
          <BottomCTA label="Применить" onClick={handleApplyFilters} />
          <button className={styles.clearButton} onClick={handleClearFilters}>
            Сбросить фильтры
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};