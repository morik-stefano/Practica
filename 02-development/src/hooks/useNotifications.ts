/**
 * Хук для работы с локальными уведомлениями браузера
 * Предупреждает пользователя о предстоящих заездах
 */

import { useEffect, useCallback } from 'react';
import type { Booking, BookingSummary } from '@/api/generated';
import { getRouteTypeLabel } from '@/utils/format';

// Хранилище таймаутов уведомлений (чтобы можно было отменить)
const notificationTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

export const useNotifications = () => {
  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      console.warn('Notification API не поддерживается в этом браузере');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      console.warn('Уведомления заблокированы пользователем');
      return false;
    }

    try {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch (error) {
      console.error('Ошибка запроса разрешения на уведомления:', error);
      return false;
    }
  }, []);

  const scheduleNotification = useCallback((booking: Booking | BookingSummary, minutesBefore: number = 60) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    if (!booking.slot) {
      return;
    }

    // Отменяем предыдущее уведомление для этой брони
    cancelNotification(booking.id);

    const bookingTime = new Date(booking.slot.start_at).getTime();
    const notifyTime = bookingTime - minutesBefore * 60 * 1000;
    const now = Date.now();

    // Если время уведомления уже прошло, не планируем
    if (notifyTime <= now) {
      return;
    }

    const timeoutId = setTimeout(() => {
      try {
        new Notification('Предстоящий заезд! 🏁', {
          body: `У вас заезд через ${minutesBefore} минут на ${getRouteTypeLabel(booking.slot!.route.type)} трассе`,
          icon: '/icons/icon-192x192.png',
          badge: '/icons/badge-72x72.png',
          tag: `booking-${booking.id}`,
          requireInteraction: true,
          data: {
            bookingId: booking.id,
            slotId: booking.slot!.id,
          },
        });
      } catch (error) {
        console.error('Ошибка показа уведомления:', error);
      } finally {
        // Удаляем таймаут из хранилища после срабатывания
        notificationTimeouts.delete(booking.id);
      }
    }, notifyTime - now);

    notificationTimeouts.set(booking.id, timeoutId);
  }, []);

  const cancelNotification = useCallback((bookingId: string) => {
    const timeoutId = notificationTimeouts.get(bookingId);
    if (timeoutId) {
      clearTimeout(timeoutId);
      notificationTimeouts.delete(bookingId);
    }
  }, []);

  // Очистка всех уведомлений при размонтировании
  useEffect(() => {
    return () => {
      notificationTimeouts.forEach((timeoutId) => {
        clearTimeout(timeoutId);
      });
      notificationTimeouts.clear();
    };
  }, []);

  return {
    requestPermission,
    scheduleNotification,
    cancelNotification,
  };
};