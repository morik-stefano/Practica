import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSlotsStore } from '@/store/slotsStore';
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
  const { slots, isLoading, error, filters, loadSlots, setFilters, clearFilters } = useSlotsStore();
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const handleSlotClick = (slot: SlotSummary) => {
    navigate(`/booking/${slot.id}`);
  };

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
    setShowFilters(false);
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

        {!isLoading && !error && slots.length > 0 && (
          <div className={styles.slotList}>
            {slots.map((slot) => (
              <button
                key={slot.id}
                className={styles.slotCard}
                onClick={() => handleSlotClick(slot)}
              >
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