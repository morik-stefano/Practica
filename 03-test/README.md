# Тестирование приложения Апекс — Картинг-центр

## Обзор

Данный каталог содержит полный набор тестов для PWA приложения картинг-центра «Апекс». Тесты покрывают:
- Утилиты форматирования
- Хуки React
- Компоненты UI
- Интеграционные сценарии

## Структура тестов

```
03-test/
├── README.md                           # Этот файл
├── vitest.config.ts                    # Конфигурация Vitest
├── setup.ts                            # Глобальная настройка тестов
├── unit/                               # Модульные тесты
│   ├── utils/
│   │   └── format.test.ts
│   └── hooks/
│       └── useFavorites.test.ts
├── components/                         # Тесты компонентов
│   └── common/
│       └── StarRating.test.tsx
├── integration/                        # Интеграционные тесты
│   └── slots/
│       └── SlotListFilter.test.tsx
└── docs/                               # Документация
    ├── TESTING_OVERVIEW.md            # Обзор стратегии тестирования
    └── BUGFIX_VALIDATION.md           # Документация исправленного бага
```

## Запуск тестов

```bash
# Запуск всех тестов в режиме наблюдения
cd 02-development && npm test

# Запуск тестов один раз
cd 02-development && npm run test:run

# Запуск с покрытием кода
cd 02-development && npx vitest run --coverage
```

## Покрытие тестами

- **Утилиты**: format.ts, storage.ts
- **Хуки**: useFavorites, useNotifications
- **Компоненты**: StarRating, Header, EmptyState, ErrorState
- **Сторы**: slotsStore, authStore, bookingsStore
- **Интеграция**: фильтрация слотов, избранное, поиск

## Типы тестов

### 1. Модульные тесты (Unit Tests)
Тестируют отдельные функции и хуки изолированно.

**Примеры:**
- `formatPrice()` - форматирование цены
- `formatPhone()` - форматирование телефона
- `useFavorites` - управление избранным
- `getMinutesUntil()` - расчёт времени

### 2. Тесты компонентов (Component Tests)
Тестируют React-компоненты с использованием Testing Library.

**Примеры:**
- StarRating - рендеринг звёзд, клики, accessibility
- Header - отображение заголовка и действий
- EmptyState - пустые состояния

### 3. Интеграционные тесты (Integration Tests)
Тестируют взаимодействие нескольких компонентов и логику.

**Примеры:**
- Фильтрация слотов по избранному
- Поиск по инструктору и дате
- Работа фильтров в SlotList

## Исправленный баг

**Файл**: `02-development/src/pages/SlotList.tsx`  
**Строка**: 64

**Проблема**: Некорректный поиск по дате из-за использования метода `includes()` для подстрочного поиска.

**Было**: 
```typescript
const dateFormats = [
  `${day}.${month}.${year}`,
  `${day}.${month}`,
];
if (dateFormats.some((format) => format.includes(query))) {
  return true;
}
```
- Поиск "1" находил все даты с цифрой 1 (1, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 31)
- Поиск "2" находил все даты с цифрой 2

**Стало**:
```typescript
// Точное совпадение дня, месяца или года (или префикс года)
if (day === query || month === query || year === query || year.startsWith(query)) {
  return true;
}
```
- Поиск "1" находит только 01.XX.XXXX (1-е число)
- Поиск "12" находит только XX.12.XXXX (декабрь)
- Поиск "2024" находит все даты 2024 года

**Документация**: `03-test/docs/BUGFIX_VALIDATION.md`

## Зависимости

Все необходимые зависимости уже установлены в `02-development/package.json`:
- vitest ^1.6.0
- @testing-library/react ^16.0.0
- @testing-library/jest-dom ^6.4.8
- @testing-library/user-event ^14.5.2
- jsdom ^24.1.0