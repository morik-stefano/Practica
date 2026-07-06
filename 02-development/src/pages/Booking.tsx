import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { slotsApi } from '@/api/slots';
import { useBookingsStore } from '@/store/bookingsStore';
import { useAuthStore } from '@/store/authStore';
import { Header } from '@/components/common/Header';
import { BottomCTA } from '@/components/common/BottomCTA';
import { Stepper } from '@/components/common/Stepper';
import { Skeleton } from '@/components/common/Skeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { BottomSheet } from '@/components/common/BottomSheet';
import { formatDateTime, formatPrice, getRouteTypeLabel, formatDuration } from '@/utils/format';
import { MAX_SEATS_PER_BOOKING, LOYALTY_REGULAR_DISCOUNT } from '@/utils/constants';
import type { Slot } from '@/api/generated';
import styles from './Booking.module.css';

export const BookingPage: React.FC = () => {
  const { slotId } = useParams<{ slotId: string }>();
  const navigate = useNavigate();
  const { profile } = useAuthStore();
  const { isCreating, error, createBooking, clearCurrentBooking } = useBookingsStore();

  const [slot, setSlot] = useState<Slot | null>(null);
  const [isLoadingSlot, setIsLoadingSlot] = useState(true);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [seatsCount, setSeatsCount] = useState(1);
  const [isSafetyChecked, setIsSafetyChecked] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isFirstBooking, setIsFirstBooking] = useState(false);
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    if (!slotId) return;
    setIsLoadingSlot(true);
    setSlotError(null);
    slotsApi.getById(slotId)
      .then((data) => {
        setSlot(data);
        setIsLoadingSlot(false);
      })
      .catch((err: unknown) => {
        setSlotError(err instanceof Error ? err.message : 'Ошибка загрузки слота');
        setIsLoadingSlot(false);
      });
  }, [slotId]);

  useEffect(() => {
    return () => {
      clearCurrentBooking();
    };
  }, [clearCurrentBooking]);

  const handleBooking = useCallback(async () => {
    if (!slotId || !slot) return;

    try {
      const response = await createBooking(
        { slot_id: slotId, seats_count: seatsCount },
        idempotencyKey,
      );
      setIsFirstBooking(response.is_first_booking);
      setShowSuccess(true);
    } catch {
      // error is set in store
    }
  }, [slotId, slot, seatsCount, createBooking, idempotencyKey]);

  const maxSeats = Math.min(
    MAX_SEATS_PER_BOOKING,
    slot?.free_seats ?? 0,
  );

  const isRegular = profile?.loyalty_status === 'regular';
  const totalPrice = (slot?.price ?? 0) * seatsCount;
  const discount = isRegular ? Math.round(totalPrice * LOYALTY_REGULAR_DISCOUNT / 100) : 0;
  const finalPrice = totalPrice - discount;

  if (isLoadingSlot) {
    return (
      <div className={styles.page}>
        <Header title="Заезд" onBack={() => navigate(-1)} />
        <div className={styles.content}>
          <Skeleton height="200px" />
          <Skeleton height="100px" />
          <Skeleton height="48px" />
        </div>
      </div>
    );
  }

  if (slotError || !slot) {
    return (
      <div className={styles.page}>
        <Header title="Заезд" onBack={() => navigate(-1)} />
        <div className={styles.content}>
          <ErrorState message={slotError || 'Слот не найден'} onRetry={() => window.location.reload()} />
        </div>
      </div>
    );
  }

  if (slot.status === 'cancelled') {
    return (
      <div className={styles.page}>
        <Header title="Заезд" onBack={() => navigate(-1)} />
        <div className={styles.content}>
          <div className={styles.unavailable}>
            <p>Этот заезд отменён. Запись невозможна.</p>
          </div>
        </div>
      </div>
    );
  }

  if (slot.free_seats === 0) {
    return (
      <div className={styles.page}>
        <Header title="Заезд" onBack={() => navigate(-1)} />
        <div className={styles.content}>
          <div className={styles.unavailable}>
            <p>Свободных мест нет.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Header title="Запись на заезд" onBack={() => navigate(-1)} />

      <div className={styles.content}>
        <div className={styles.card}>
          <h2 className={styles.slotTitle}>{formatDateTime(slot.start_at)}</h2>

          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Трасса</span>
            <span className={styles.detailValue}>
              {getRouteTypeLabel(slot.route.type)} ({formatDuration(slot.route.duration_min)})
            </span>
          </div>

          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Маршал</span>
            <span className={styles.detailValue}>{slot.instructor.name}</span>
          </div>

          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Свободно мест</span>
            <span className={styles.detailValue}>{slot.free_seats}</span>
          </div>

          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Место сбора</span>
            <span className={styles.detailValue}>{slot.meeting_point}</span>
          </div>

          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Цена за место</span>
            <span className={styles.detailValue}>{formatPrice(slot.price)}</span>
          </div>
        </div>

        <div className={styles.bookingSection}>
          <Stepper
            label="Количество участников"
            value={seatsCount}
            min={1}
            max={maxSeats}
            onChange={setSeatsCount}
          />

          {isFirstBooking && (
            <label className={styles.safetyCheck}>
              <input
                type="checkbox"
                checked={isSafetyChecked}
                onChange={(e) => setIsSafetyChecked(e.target.checked)}
                className={styles.checkbox}
              />
              <span>Я ознакомлен с правилами техники безопасности и обязуюсь их соблюдать.</span>
            </label>
          )}
        </div>

        <div className={styles.priceCard}>
          <div className={styles.priceRow}>
            <span>Цена ({seatsCount} × {formatPrice(slot.price)})</span>
            <span>{formatPrice(totalPrice)}</span>
          </div>
          {isRegular && (
            <div className={styles.priceRow}>
              <span className={styles.discountLabel}>Скидка 10% (Постоянный клиент)</span>
              <span className={styles.discountValue}>−{formatPrice(discount)}</span>
            </div>
          )}
          <div className={`${styles.priceRow} ${styles.totalRow}`}>
            <span>Итого</span>
            <span className={styles.totalPrice}>{formatPrice(finalPrice)}</span>
          </div>
          <p className={styles.paymentNote}>Оплата на месте: наличные или перевод.</p>
        </div>

        {error && <p className={styles.error}>{error}</p>}
      </div>

      <BottomCTA
        label="Забронировать"
        onClick={handleBooking}
        disabled={
          isCreating ||
          (isFirstBooking && !isSafetyChecked) ||
          maxSeats === 0
        }
        loading={isCreating}
      />

      <BottomSheet isOpen={showSuccess} onClose={() => navigate('/my-bookings')}>
        <div className={styles.successContent}>
          <div className={styles.successIcon}>✅</div>
          <h2 className={styles.successTitle}>Вы записаны!</h2>
          <p className={styles.successText}>
            {formatDateTime(slot.start_at)} · {seatsCount} чел · {formatPrice(finalPrice)}
          </p>
          <p className={styles.successNote}>
            Оплата на месте. Напоминание придёт за 24 часа до старта.
          </p>
          <BottomCTA
            label="Мои записи"
            onClick={() => navigate('/my-bookings')}
          />
        </div>
      </BottomSheet>
    </div>
  );
};