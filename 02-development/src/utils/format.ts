/**
 * Утилиты форматирования для PWA картинг-центра
 */

export function formatPrice(price: number): string {
  return `${price.toLocaleString('ru-RU')} ₽`;
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
  });
}

export function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(minutes: number): string {
  return `${minutes} мин`;
}

export function formatPhone(phone: string): string {
  // +79991234567 → +7 (999) 123-45-67
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return `+7 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7, 9)}-${cleaned.slice(9, 11)}`;
  }
  return phone;
}

export function getMinutesUntil(dateStr: string): number {
  const now = Date.now();
  const target = new Date(dateStr).getTime();
  return Math.max(0, Math.floor((target - now) / 60000));
}

export function getHoursUntil(dateStr: string): number {
  return Math.floor(getMinutesUntil(dateStr) / 60);
}

export function canCancel(startAt: string, hoursThreshold: number = 5): boolean {
  return getHoursUntil(startAt) >= hoursThreshold;
}

export function formatCancelDeadline(dateStr: string, hoursThreshold: number = 5): string {
  const date = new Date(dateStr);
  const deadline = new Date(date.getTime() - hoursThreshold * 60 * 60 * 1000);
  return deadline.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getRouteTypeLabel(type: 'novice' | 'experienced'): string {
  return type === 'novice' ? 'Новичковая' : 'Опытная';
}

export function getBookingStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    active: 'Активна',
    cancelled: 'Отменена',
    late_cancel: 'Поздняя отмена',
    club_cancelled: 'Отменён центром',
  };
  return labels[status] ?? status;
}

export function getSlotStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    scheduled: 'Запланирован',
    cancelled: 'Отменён',
  };
  return labels[status] ?? status;
}

export function getLoyaltyStatusLabel(status: 'novice' | 'regular'): string {
  return status === 'regular' ? 'Постоянный клиент' : 'Новичок трассы';
}