import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBookingsStore } from '@/store/bookingsStore';
import { useNotifications } from '@/hooks/useNotifications';
import { Header } from '@/components/common/Header';
import { BookingCardSkeleton } from '@/components/common/Skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { formatDateTime, formatPrice, getBookingStatusLabel } from '@/utils/format';
import type { BookingStatus } from '@/api/generated';
import styles from './MyBookings.module.css';

type Tab = 'upcoming' | 'history';

export const MyBookingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { bookings, isLoading, error, loadBookings } = useBookingsStore();
  const [activeTab, setActiveTab] = useState<Tab>('upcoming');
  const { requestPermission, scheduleNotification, cancelNotification } = useNotifications();

  const upcomingBookings = bookings.filter(
    (b) => b.status === 'active',
  );
  const historyBookings = bookings.filter(
    (b) => ['cancelled', 'late_cancel', 'club_cancelled'].includes(b.status),
  );

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    // Запрашиваем разрешение на уведомления при первом посещении
    if ('Notification' in window && Notification.permission === 'default') {
      requestPermission();
    }
  }, [requestPermission]);

  useEffect(() => {
    // Планируем уведомления для предстоящих броней
    if ('Notification' in window && Notification.permission === 'granted') {
      upcomingBookings.forEach((booking) => {
        if (booking.slot) {
          scheduleNotification(booking, 60);
        }
      });
    }

    // Отменяем уведомления для отменённых броней
    bookings.forEach((booking) => {
      if (booking.status !== 'active') {
        cancelNotification(booking.id);
      }
    });
  }, [upcomingBookings, bookings, scheduleNotification, cancelNotification]);

  const displayBookings =
    activeTab === 'upcoming' ? upcomingBookings : historyBookings;

  const getStatusColor = (status: BookingStatus): string => {
    switch (status) {
      case 'active':
        return styles.statusActive;
      case 'cancelled':
        return styles.statusCancelled;
      case 'late_cancel':
        return styles.statusLateCancel;
      case 'club_cancelled':
        return styles.statusClubCancelled;
      default:
        return '';
    }
  };

  return (
    <div className={styles.page}>
      <Header title="Мои записи" />

      <div className={styles.content}>
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'upcoming' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            Предстоящие ({upcomingBookings.length})
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'history' ? styles.tabActive : ''}`}
            onClick={() => setActiveTab('history')}
          >
            История ({historyBookings.length})
          </button>
        </div>

        {isLoading && (
          <div className={styles.bookingList}>
            {[...Array(3)].map((_, i) => (
              <BookingCardSkeleton key={i} />
            ))}
          </div>
        )}

        {error && !isLoading && (
          <ErrorState message={error} onRetry={loadBookings} />
        )}

        {!isLoading && !error && displayBookings.length === 0 && (
          <EmptyState
            title={
              activeTab === 'upcoming'
                ? 'Нет предстоящих записей'
                : 'Нет истории записей'
            }
            description={
              activeTab === 'upcoming'
                ? 'Запишитесь на заезд в расписании'
                : 'Здесь будет история ваших записей'
            }
            actionLabel={
              activeTab === 'upcoming' ? 'К расписанию' : undefined
            }
            onAction={
              activeTab === 'upcoming' ? () => navigate('/slots') : undefined
            }
          />
        )}

        {!isLoading && !error && displayBookings.length > 0 && (
          <div className={styles.bookingList}>
            {displayBookings.map((booking) => (
              <button
                key={booking.id}
                className={styles.bookingCard}
                onClick={() => navigate(`/booking-detail/${booking.id}`)}
              >
                <div className={styles.bookingHeader}>
                  <span className={styles.bookingDate}>
                    {booking.slot
                      ? formatDateTime(booking.slot.start_at)
                      : 'Дата неизвестна'}
                  </span>
                  <span
                    className={`${styles.statusBadge} ${getStatusColor(booking.status)}`}
                  >
                    {getBookingStatusLabel(booking.status)}
                  </span>
                </div>

                {booking.slot && (
                  <>
                    <div className={styles.bookingInfo}>
                      <span>
                        {booking.slot.route.type === 'novice' ? 'Новичковая' : 'Опытная'} трасса
                      </span>
                      <span>👤 {booking.slot.instructor.name}</span>
                    </div>

                    <div className={styles.bookingFooter}>
                      <span>{booking.seats_count} чел · {formatPrice(booking.price_total)}</span>
                      {booking.status === 'active' && (
                        <span className={styles.viewDetails}>Подробнее →</span>
                      )}
                    </div>

                    {booking.status === 'club_cancelled' && booking.cancellation_reason && (
                      <p className={styles.cancelReason}>
                        Причина: {booking.cancellation_reason}
                      </p>
                    )}
                  </>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};