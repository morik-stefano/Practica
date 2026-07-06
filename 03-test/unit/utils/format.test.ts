import { describe, it, expect } from 'vitest';
import {
  formatPrice,
  formatDate,
  formatTime,
  formatDateTime,
  formatDuration,
  formatPhone,
  getMinutesUntil,
  getHoursUntil,
  canCancel,
  formatCancelDeadline,
  getRouteTypeLabel,
  getBookingStatusLabel,
  getSlotStatusLabel,
  getLoyaltyStatusLabel,
} from '@/utils/format';

describe('formatPrice', () => {
  it('форматирует цену с разделителями тысяч', () => {
    expect(formatPrice(1000)).toBe('1 000 ₽');
    expect(formatPrice(1500)).toBe('1 500 ₽');
    expect(formatPrice(10000)).toBe('10 000 ₽');
  });

  it('обрабатывает нулевую цену', () => {
    expect(formatPrice(0)).toBe('0 ₽');
  });

  it('обрабатывает цену меньше тысячи', () => {
    expect(formatPrice(500)).toBe('500 ₽');
    expect(formatPrice(99)).toBe('99 ₽');
  });
});

describe('formatDate', () => {
  it('форматирует дату в русском формате', () => {
    const result = formatDate('2024-12-25T10:00:00');
    expect(result).toContain('25');
    expect(result).toContain('декабря');
    expect(result).toContain('ср'); // среда
  });

  it('обрабатывает разные даты', () => {
    const result = formatDate('2024-01-15T10:00:00');
    expect(result).toContain('15');
    expect(result).toContain('января');
  });
});

describe('formatTime', () => {
  it('форматирует время в HH:MM', () => {
    expect(formatTime('2024-12-25T14:30:00')).toBe('14:30');
    expect(formatTime('2024-12-25T09:05:00')).toBe('09:05');
    expect(formatTime('2024-12-25T00:00:00')).toBe('00:00');
  });
});

describe('formatDateTime', () => {
  it('форматирует дату и время вместе', () => {
    const result = formatDateTime('2024-12-25T14:30:00');
    expect(result).toContain('25');
    expect(result).toContain('декабря');
    expect(result).toContain('14:30');
  });
});

describe('formatDuration', () => {
  it('форматирует длительность в минутах', () => {
    expect(formatDuration(15)).toBe('15 мин');
    expect(formatDuration(60)).toBe('60 мин');
    expect(formatDuration(1)).toBe('1 мин');
  });
});

describe('formatPhone', () => {
  it('форматирует российский номер телефона', () => {
    expect(formatPhone('+79991234567')).toBe('+7 (999) 123-45-67');
    expect(formatPhone('+78005553535')).toBe('+7 (800) 555-35-35');
  });

  it('обрабатывает номер без плюса', () => {
    expect(formatPhone('79991234567')).toBe('+7 (999) 123-45-67');
  });

  it('обрабатывает номер с нецифровыми символами', () => {
    expect(formatPhone('+7 (999) 123-45-67')).toBe('+7 (999) 123-45-67');
  });

  it('возвращает исходный номер при неверной длине', () => {
    expect(formatPhone('12345')).toBe('12345');
    expect(formatPhone('+7123456789012')).toBe('+7123456789012');
  });
});

describe('getMinutesUntil', () => {
  it('возвращает положительное количество минут до будущей даты', () => {
    const future = new Date();
    future.setHours(future.getHours() + 2);
    const result = getMinutesUntil(future.toISOString());
    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThanOrEqual(120);
  });

  it('возвращает 0 для прошедшей даты', () => {
    const past = new Date();
    past.setHours(past.getHours() - 1);
    const result = getMinutesUntil(past.toISOString());
    expect(result).toBe(0);
  });

  it('возвращает 0 для текущей даты', () => {
    const now = new Date();
    const result = getMinutesUntil(now.toISOString());
    expect(result).toBe(0);
  });
});

describe('getHoursUntil', () => {
  it('возвращает часы до даты', () => {
    const future = new Date();
    future.setHours(future.getHours() + 3);
    const result = getHoursUntil(future.toISOString());
    expect(result).toBeGreaterThanOrEqual(2);
    expect(result).toBeLessThanOrEqual(3);
  });
});

describe('canCancel', () => {
  it('разрешает отмену если достаточно времени', () => {
    const future = new Date();
    future.setHours(future.getHours() + 6);
    expect(canCancel(future.toISOString(), 5)).toBe(true);
  });

  it('запрещает отмену если мало времени', () => {
    const future = new Date();
    future.setHours(future.getHours() + 3);
    expect(canCancel(future.toISOString(), 5)).toBe(false);
  });

  it('использует порог по умолчанию 5 часов', () => {
    const future = new Date();
    future.setHours(future.getHours() + 4);
    expect(canCancel(future.toISOString())).toBe(false);
  });
});

describe('formatCancelDeadline', () => {
  it('возвращает время дедлайна для отмены', () => {
    const date = new Date('2024-12-25T14:00:00');
    const result = formatCancelDeadline(date.toISOString(), 5);
    expect(result).toBe('09:00'); // 14:00 - 5 часов = 09:00
  });
});

describe('getRouteTypeLabel', () => {
  it('возвращает "Новичковая" для novice', () => {
    expect(getRouteTypeLabel('novice')).toBe('Новичковая');
  });

  it('возвращает "Опытная" для experienced', () => {
    expect(getRouteTypeLabel('experienced')).toBe('Опытная');
  });
});

describe('getBookingStatusLabel', () => {
  it('возвращает правильные метки для статусов', () => {
    expect(getBookingStatusLabel('active')).toBe('Активна');
    expect(getBookingStatusLabel('cancelled')).toBe('Отменена');
    expect(getBookingStatusLabel('late_cancel')).toBe('Поздняя отмена');
    expect(getBookingStatusLabel('club_cancelled')).toBe('Отменён центром');
  });

  it('возвращает исходный статус для неизвестного статуса', () => {
    expect(getBookingStatusLabel('unknown')).toBe('unknown');
  });
});

describe('getSlotStatusLabel', () => {
  it('возвращает правильные метки для статусов слотов', () => {
    expect(getSlotStatusLabel('scheduled')).toBe('Запланирован');
    expect(getSlotStatusLabel('cancelled')).toBe('Отменён');
  });

  it('возвращает исходный статус для неизвестного статуса', () => {
    expect(getSlotStatusLabel('unknown')).toBe('unknown');
  });
});

describe('getLoyaltyStatusLabel', () => {
  it('возвращает "Постоянный клиент" для regular', () => {
    expect(getLoyaltyStatusLabel('regular')).toBe('Постоянный клиент');
  });

  it('возвращает "Новичок трассы" для novice', () => {
    expect(getLoyaltyStatusLabel('novice')).toBe('Новичок трассы');
  });
});