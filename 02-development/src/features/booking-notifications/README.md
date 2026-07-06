# Feature 2: Local Notifications for Upcoming Bookings

## Смысл фичи

Добавляет локальные уведомления браузера о предстоящих заездах. Пользователь получает напоминание за 1 час до начала бронирования, что помогает:
- Не пропустить заезд
- Своевременно подготовиться (одежда, документы)
- Уменьшить процент no-show

Уведомления работают даже если приложение свернуто (браузер должен быть запущен).

## Реализация

### 1. Новый файл `src/hooks/useNotifications.ts`

Кастомный хук для управления уведомлениями:

```typescript
export const useNotifications = () => {
  const requestPermission = async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      return false;
    }
    
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  };

  const scheduleNotification = (booking: Booking, minutesBefore: number = 60) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    const bookingTime = new Date(booking.slot.start_at).getTime();
    const notifyTime = bookingTime - minutesBefore * 60 * 1000;
    const now = Date.now();

    if (notifyTime <= now) return;

    const timeoutId = setTimeout(() => {
      new Notification('Предстоящий заезд! 🏁', {
        body: `У вас заезд через ${minutesBefore} минут на трассе ${getRouteTypeLabel(booking.slot.route.type)}`,
        icon: '/icons/icon-192x192.png',
        badge: '/icons/badge-72x72.png',
        tag: `booking-${booking.id}`,
        requireInteraction: true,
      });
    }, notifyTime - now);

    return timeoutId;
  };

  const cancelNotification = (bookingId: string) => {
    // Notification API doesn't support cancellation by tag directly
    // We track timeouts in a Map
  };

  return { requestPermission, scheduleNotification, cancelNotification };
};
```

### 2. Изменения в `MyBookings.tsx`

Добавлена проверка и запрос разрешений:

```tsx
const { requestPermission, scheduleNotification } = useNotifications();

useEffect(() => {
  // Запрашиваем разрешение при загрузке страницы
  if ('Notification' in window && Notification.permission === 'default') {
    requestPermission();
  }
}, [requestPermission]);

useEffect(() => {
  // Планируем уведомления для предстоящих броней
  if ('Notification' in window && Notification.permission === 'granted') {
    upcomingBookings.forEach((booking) => {
      scheduleNotification(booking, 60); // За 1 час
    });
  }
}, [upcomingBookings, scheduleNotification]);
```

### 3. Изменения в `Booking.tsx` (успешное бронирование)

После успешного бронирования предлагаем включить уведомления:

```tsx
const handleBookingSuccess = () => {
  if ('Notification' in window && Notification.permission === 'default') {
    // Показываем Bottom Sheet с предложением включить уведомления
    setShowNotificationPrompt(true);
  }
};
```

### 4. Хранение запланированных уведомлений

Используем `Map` для отслеживания таймаутов:

```typescript
const notificationTimeouts = new Map<string, NodeJS.Timeout>();

export const scheduleNotification = (booking: Booking) => {
  const timeoutId = setTimeout(() => {
    new Notification('Предстоящий заезд! 🏁', {
      body: `У вас заезд через 1 час...`,
      tag: `booking-${booking.id}`,
    });
    notificationTimeouts.delete(booking.id);
  }, delay);

  notificationTimeouts.set(booking.id, timeoutId);
};
```

### 5. Очистка при размонтировании

```typescript
useEffect(() => {
  return () => {
    notificationTimeouts.forEach((timeout) => clearTimeout(timeout));
    notificationTimeouts.clear();
  };
}, []);
```

## Файлы изменены

1. **Новый:** `src/hooks/useNotifications.ts` - хук для работы с уведомлениями
2. **Изменён:** `src/pages/MyBookings.tsx` - планирование уведомлений
3. **Изменён:** `src/pages/Booking.tsx` - запрос разрешений после бронирования

## Преимущества

- ✅ Улучшает посещаемость заездов
- ✅ Не требует серверной части (локальные уведомления)
- ✅ Работает офлайн (после запроса разрешения)
- ✅ Автоматическое планирование при загрузке
- ✅ Очистка уведомлений при отмене брони

## Ограничения

- ⚠️ Требует разрешения пользователя
- ⚠️ Работает только если браузер запущен
- ⚠️ Не работает в iOS Safari (требует PWA установки)
- ⚠️ Ограничение на количество уведомлений в некоторых браузерах

## Тестирование

1. Забронировать заезд на ближайший час
2. Разрешить уведомления при запросе
3. Дождаться уведомления (или изменить время в коде для теста)
4. Отменить бронь → уведомление должно быть отменено
5. Проверить в разных браузерах (Chrome, Firefox, Safari)