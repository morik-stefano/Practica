/**
 * Утилита для работы с localStorage
 * (с обработкой ошибок для режима инкогнито и SSR)
 */

export function getItem<T = string>(key: string): T | null {
  try {
    const item = localStorage.getItem(key);
    if (item === null) return null;
    return JSON.parse(item) as T;
  } catch {
    return null;
  }
}

export function setItem<T = string>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage недоступен — игнорируем
  }
}

export function removeItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // localStorage недоступен — игнорируем
  }
}

export function clear(): void {
  try {
    localStorage.clear();
  } catch {
    // localStorage недоступен — игнорируем
  }
}