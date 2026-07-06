import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { bookingsApi } from '@/api/bookings';
import { useBookingsStore } from '@/store/bookingsStore';
import { Header } from '@/components/common/Header';
import { BottomCTA } from '@/components/common/BottomCTA';
import { StarRating } from '@/components/common/StarRating';
import { BottomSheet } from '@/components/common/BottomSheet';
import { ErrorState } from '@/components/common/ErrorState';
import { formatDateTime, formatPrice, getBookingStatusLabel, canCancel } from '@/utils/format';
import { CANCEL_HOURS_BEFORE } from '@/utils/constants';
import type { Booking, BookingStatus } from '@/api/generated';
import styles from './BookingDetail.module.css';

export const BookingDetailPage: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { cancelBooking, isCancelling, error } = useBookingsStore();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [rating, setRating] = useState(0);

  useEffect(() => {
    if (!bookingId) return;
    setIsLoading(true);
    setLoadError(null);
    bookingsApi.getById(bookingId)
      .then((data) => {
        setBooking(data);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        setLoadError(err instanceof Error ? err.message : 'Ошибка загрузки брони');
        setIsLoading(false);
      });
  }, [bookingId]);

  const handleCancel = useCallback(async () => {
    if (!bookingId) return;
    try {
      await cancelBooking(bookingId);
      setShowCancelConfirm(false);
      // Refresh booking data
      bookingsApi.getById(bookingId).then(setBooking);
    } catch {
      // error is set in store
    }
  }, [bookingId, cancelBooking]);

  const canCancelBooking = booking ? canCancel(booking.slot?.start_at || '', CANCEL_HOURS_BEFORE) : false;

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

  if (isLoading) {
    return (
      <div className={styles.page}>
        <Header title="Запись" onBack={() => navigate(-1)} />
        <div className={styles.content}>
          <div className={styles.skeletonCard}>
            <div className={styles.skeletonLine} style={{ width: '60%', height: '24px' }} />
            <div className={styles.skeletonLine} style={{ width: '40%', height: '16px' }} />
            <div className={styles.skeletonLine} style={{ width: '80%', height: '16px' }} />
          </div>
        </div>
      </div>
    );
  }

  if (loadError || !booking) {
    return (
      <div className={styles.page}>
        <Header title="Запись" onBack={() => navigate(-1)} />
        <div className={styles.content}>
          <ErrorState message={loadError || 'Бронь не найдена'} onRetry={() => window.location.reload()} />
        </div>
      </div>
    );
  }

  const isCompleted = booking.status === 'active' && new Date(booking.slot?.start_at || '').getTime() < Date.now();
  const canRate = isCompleted && booking.status !== 'club_cancelled';

  return (
    <div className={styles.page}>
      <Header title="Запись" onBack={() => navigate(-1)} />

      <div className={styles.content}>
        <div className={styles.card}>
          <div className={styles.statusRow}>
            <span className={`${styles.statusBadge} ${getStatusColor(booking.status)}`}>
              {getBookingStatusLabel(booking.status)}
            </span>
          </div>

          <h2 className={styles.title}>
            {booking.slot ? formatDateTime(booking.slot.start_at) : 'Дата неизвестна'}
          </h2>

          {booking.slot && (
            <>
              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Трасса</span>
                <span className={styles.detailValue}>
                  {booking.slot.route.type === 'novice' ? 'Новичковая' : 'Опытная'} ({booking.slot.route.duration_min} мин)
                </span>
              </div>

              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Маршал</span>
                <span className={styles.detailValue}>{booking.slot.instructor.name}</span>
              </div>

              <div className={styles.detailRow}>
                <span className={styles.detailLabel}>Место сбора</span>
                <span className={styles.detailValue}>{booking.slot.meeting_point}</span>
              </div>
            </>
          )}

          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Участников</span>
            <span className={styles.detailValue}>{booking.seats_count} чел</span>
          </div>

          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Сумма</span>
            <span className={styles.detailValue}>{formatPrice(booking.price_total)}</span>
          </div>

          {booking.cancelled_at && (
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}>Отменена</span>
              <span className={styles.detailValue}>{formatDateTime(booking.cancelled_at)}</span>
            </div>
          )}

          {booking.cancellation_reason && (
            <div className={styles.cancelReason}>
              <strong>Причина отмены:</strong> {booking.cancellation_reason}
            </div>
          )}
        </div>

        {canRate && (
          <div className={styles.ratingSection}>
            <h3 className={styles.ratingTitle}>Оцените маршала</h3>
            <StarRating value={rating} onChange={setRating} />
            <p className={styles.ratingNote}>Ваша оценка поможет нам стать лучше</p>
          </div>
        )}

        {!canCancelBooking && booking.status === 'active' && (
          <div className={styles.warningBox}>
            <p>Отмена через приложение доступна минимум за {CANCEL_HOURS_BEFORE} часов до старта.</p>
            <p className={styles.phoneHint}>Для поздней отмены позвоните в центр: +7 (999) 123-45-67</p>
          </div>
        )}

        {error && <p className={styles.error}>{error}</p>}
      </div>

      {booking.status === 'active' && canCancelBooking && (
        <BottomCTA
          label="Отменить запись"
          onClick={() => setShowCancelConfirm(true)}
          disabled={isCancelling}
          loading={isCancelling}
          variant="secondary"
        />
      )}

      <BottomSheet isOpen={showCancelConfirm} onClose={() => setShowCancelConfirm(false)}>
        <h3 className={styles.cancelTitle}>Отмена записи</h3>
        <p className={styles.cancelText}>
          Вы уверены, что хотите отменить запись на {booking.slot ? formatDateTime(booking.slot.start_at) : ''}?
        </p>
        {!canCancel(booking.slot?.start_at || '', CANCEL_HOURS_BEFORE) && (
          <p className={styles.cancelWarning}>
            Внимание: до старта меньше {CANCEL_HOURS_BEFORE} часов. Отмена будет считаться поздней.
          </p>
        )}
        <div className={styles.cancelActions}>
          <BottomCTA
            label="Отменить"
            onClick={handleCancel}
            loading={isCancelling}
            variant="secondary"
          />
          <button
            className={styles.cancelBack}
            onClick={() => setShowCancelConfirm(false)}
          >
            Вернуться
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};