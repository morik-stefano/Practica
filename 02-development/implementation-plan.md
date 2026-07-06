# План реализации — Картинг-центр «Апекс»

**Дата:** 2026-07-06  
**Источник:** `01-analysis/onboarding-domain-entities.md`, API-спецификации (`01-analysis/api/`)

---

## 1. Стек технологий

### Фронтенд (PWA)

| Компонент | Технология | Обоснование |
|---|---|---|
| **Фреймворк** | React 18 + TypeScript | Широкая экосистема, компонентный подход, отличная поддержка PWA |
| **Сборка** | Vite | Быстрая сборка, встроенная поддержка PWA через `vite-plugin-pwa` |
| **Маршрутизация** | React Router v6 | SPA-навигация с вложенными маршрутами |
| **Управление состоянием** | React Context + useReducer / Zustand | Достаточно для MVP (несколько страниц, простое состояние) |
| **UI-компоненты** | Без UI-библиотеки (кастомные) | Требования к крупным тач-зонам, высокому контрасту, mobile-first — кастомный дизайн под специфику картинг-центра |
| **Service Worker** | Workbox (vite-plugin-pwa) | Кеширование статики, офлайн-страница, push-уведомления |
| **HTTP-клиент** | fetch (нативный) + кастомная обёртка | Минимум зависимостей, тонкая интеграция с idempotency-key |
| **Формы** | React Hook Form | Лёгкая валидация формы регистрации и бронирования |
| **Типизация** | TypeScript strict | Полная типизация API-контрактов |

### Тестирование

| Компонент | Технология |
|---|---|
| **Unit-тесты** | Vitest + React Testing Library |
| **E2E-тесты** | Playwright |
| **API-контракт** | OpenAPI Generator (генерация TypeScript-типов из спецификаций) |

### Инфраструктура

| Компонент | Технология |
|---|---|
| **Хостинг** | Vercel / Netlify (static PWA) |
| **CI/CD** | GitHub Actions |
| **Мониторинг** | Sentry (error tracking) |

---

## 2. Этапы реализации

### Этап 0: Инфраструктура и типажи (3 дня)

- [x] Изучить API-контракты (OpenAPI спецификации) ✅
- [ ] Сгенерировать TypeScript-типы из OpenAPI (итоговый файл `src/api/generated.ts`)
- [ ] Инициализировать React + Vite + TypeScript проект
- [ ] Настроить `vite-plugin-pwa` (Service Worker, манифест, иконки)
- [ ] Настроить маршрутизацию (React Router)
- [ ] Настроить базовый каркас PWA (таб-бар, хедер, нижний CTA — по `00-foundations.md`)
- [ ] Настроить CI/CD (GitHub Actions → деплой на Vercel/Netlify)
- [ ] Подготовить общие компоненты: скелетон, заглушки (Empty / Error), Snackbar

### Этап 1: Аутентификация (3 дня)

- [ ] **Экран SCR-001: Регистрация/Вход**
  - Шаг 1: ввод номера телефона (`POST /auth/request-code`)
  - Шаг 2: ввод SMS-кода (`POST /auth/verify-code`)
  - Обработка: таймер повторной отправки (60s), скелетон, ошибки
- [ ] Хранилище: сохранение `access_token` + `refresh_token` (localStorage / SecureStore)
- [ ] Интерцептор: автоматический refresh токена (`POST /auth/refresh`)
- [ ] Push-токен: регистрация после первой записи (`POST /auth/push-tokens`)
- [ ] Logout: очистка токенов + `POST /auth/logout`

### Этап 2: Список слотов (3 дня)

- [ ] **Экран SCR-002: Список слотов**
  - Загрузка: `GET /slots` (по умолчанию 7 дней)
  - Отображение: карточки слотов (время, трасса, маршал, свободные места, цена)
  - Состояния: Loading (скелетон) → Content → Empty → Error
  - Заполненные слоты (free_seats = 0) — пометка «Мест нет»
  - Отменённые слоты — пометка «Отменён»
- [ ] **Bottom Sheet BS-001: Фильтры**
  - Фильтр по типу трассы (novice / experienced)
  - Переключатель «только свободные места»
  - Применение фильтров через query-параметры `GET /slots?route_type=&only_available=`
- [ ] Навигация: тап по слоту → SCR-003

### Этап 3: Бронирование (4 дня)

- [ ] **Экран SCR-003: Карточка слота + Оформление**
  - Отображение: полная информация о слоте (`GET /slots/{slotId}`)
  - Выбор количества участников (stepper 1–3, с учётом лимита трассы)
  - **Галочка ТБ** (только для первой брони — `is_first_booking` с бэкенда)
  - Итоговая цена (цена × кол-во мест, с учётом скидки 10% для regular)
  - Кнопка «Забронировать» (с Idempotency-Key)
  - Обработка ошибок: slot_full, double_booking, slot_cancelled
- [ ] **Bottom Sheet BS-002: Успех бронирования**
  - Анимация успеха
  - Запрос разрешения на push-уведомления (если ещё не запрашивали)
  - Кнопка «Мои записи» → SCR-004

### Этап 4: Мои записи и отмена (3 дня)

- [ ] **Экран SCR-004: Мои записи**
  - Загрузка: `GET /bookings` (фильтр по статусам)
  - Группировка: предстоящие (active) → история (cancelled, club_cancelled, late_cancel)
  - Отображение статусов: active, cancelled, club_cancelled (с причиной)
- [ ] **Экран SCR-005: Детали записи**
  - Полная информация о брони (`GET /bookings/{bookingId}`)
  - Кнопка «Отменить» (активна если ≥ 5 ч до старта)
  - **Bottom Sheet BS-003: Подтверждение отмены**
  - Обработка: отмена → статус cancelled, освобождение мест
  - Если < 5 ч: кнопка скрыта, показывается предупреждение + телефон центра
- [ ] **Блок оценки маршала** (в составе SCR-005)
  - Звёзды 1–5, только для состоявшегося заезда
  - Блокировка при No-Show
  - Изменение ранее выставленной оценки

### Этап 5: Профиль и лояльность (2 дня)

- [ ] **Экран SCR-006: Профиль**
  - Отображение: `GET /profile`
  - Номер телефона
  - Имя (редактирование через `PATCH /profile`)
  - Баллы лояльности, статус («Новичок трассы» / «Постоянный клиент»)
  - История заездов
  - История оценок маршалов
  - Выход из аккаунта
  - Удаление аккаунта

### Этап 6: Уведомления и push (2 дня)

- [ ] Push-напоминание за 24 часа (Service Worker + серверная отправка)
- [ ] Push-уведомление об отмене центром
- [ ] Обработка клика по push-уведомлению (навигация на детали брони)
- [ ] Запрос разрешения на push (в BS-002)
- [ ] Регистрация / обновление push-токена при входе

### Этап 7: Тестирование и отладка (4 дня)

- [ ] **Unit-тесты (Vitest):**
  - API-клиент (интерцепторы, refresh токена)
  - Компоненты: форма регистрации, stepper бронирования, оценка
  - Утилиты: форматирование дат, цены, расчёт скидки
  - Reducer / состояние: управление бронями, фильтрация
- [ ] **E2E-тесты (Playwright):**
  - Happy path: регистрация → просмотр слотов → бронирование → просмотр в «Мои записи»
  - Отмена брони
  - Оценка маршала
  - Обработка ошибок: слот полон, поздняя отмена
- [ ] **Тестирование PWA:**
  - Lighthouse (Progressive Web App check)
  - Service Worker: кеширование, офлайн-страница
  - Push-уведомления в разных браузерах

### Этап 8: Production-деплой (2 дня)

- [ ] Настройка Production-окружения
- [ ] Проверка manifest.json, иконок, маскируемых иконок (maskable icons)
- [ ] Настройка Sentry (error tracking)
- [ ] Финальное тестирование на мобильных устройствах (iOS Safari, Android Chrome)
- [ ] Деплой на Vercel/Netlify

---

## 3. Структура проекта (02-development/)

```
02-development/
├── public/
│   ├── manifest.json           # PWA манифест
│   ├── icons/                  # Иконки для PWA
│   ├── sw.js                   # Service Worker (генерируется Vite)
│   └── index.html
├── src/
│   ├── api/
│   │   ├── client.ts           # HTTP-клиент (fetch + interceptor)
│   │   ├── generated.ts        # Типы из OpenAPI (авто-генерация)
│   │   ├── auth.ts             # Auth API
│   │   ├── slots.ts            # Slots API
│   │   ├── bookings.ts         # Bookings API
│   │   └── profile.ts          # Profile API
│   ├── components/
│   │   ├── common/             # Переиспользуемые компоненты
│   │   │   ├── Header.tsx
│   │   │   ├── TabBar.tsx
│   │   │   ├── BottomCTA.tsx
│   │   │   ├── BottomSheet.tsx  # BS-001, BS-002, BS-003
│   │   │   ├── Skeleton.tsx
│   │   │   ├── EmptyState.tsx
│   │   │   ├── ErrorState.tsx
│   │   │   ├── Snackbar.tsx
│   │   │   ├── StarRating.tsx
│   │   │   └── Stepper.tsx     # Выбор количества мест
│   │   ├── slots/
│   │   │   ├── SlotCard.tsx
│   │   │   ├── SlotList.tsx
│   │   │   └── FilterSheet.tsx # BS-001
│   │   ├── bookings/
│   │   │   ├── BookingCard.tsx
│   │   │   ├── BookingList.tsx
│   │   │   ├── BookingDetail.tsx
│   │   │   ├── CancelSheet.tsx  # BS-003
│   │   │   └── SuccessSheet.tsx # BS-002
│   │   └── profile/
│   │       └── ProfileInfo.tsx
│   ├── pages/
│   │   ├── Registration.tsx     # SCR-001
│   │   ├── SlotList.tsx        # SCR-002
│   │   ├── Booking.tsx         # SCR-003
│   │   ├── MyBookings.tsx      # SCR-004
│   │   ├── BookingDetail.tsx   # SCR-005
│   │   └── Profile.tsx         # SCR-006
│   ├── store/
│   │   ├── authStore.ts        # Состояние аутентификации
│   │   ├── slotsStore.ts       # Состояние слотов и фильтров
│   │   └── bookingsStore.ts    # Состояние броней
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useSlots.ts
│   │   ├── useBookings.ts
│   │   ├── useProfile.ts
│   │   └── useNotifications.ts
│   ├── utils/
│   │   ├── format.ts           # Форматирование дат, цен
│   │   ├── constants.ts
│   │   └── storage.ts          # localStorage wrapper
│   ├── App.tsx                 # Маршрутизация + AuthGuard
│   ├── main.tsx                # Точка входа
│   └── styles/
│       ├── global.css          # Глобальные стили, CSS-переменные
│       └── tokens.css          # Токены: контраст, отступы, тач-зоны
├── tests/
│   ├── unit/
│   └── e2e/
├── package.json
├── vite.config.ts
├── tsconfig.json
└── .github/
    └── workflows/
        └── deploy.yml
```

---

## 4. Матрица экранов и API-endpoints

| Экран | Компонент | API Endpoint | Метод |
|---|---|---|---|
| SCR-001 | Registration | `/auth/request-code`, `/auth/verify-code` | POST |
| SCR-002 | SlotList | `/slots` | GET |
| BS-001 | FilterSheet | `/slots?route_type=&only_available=` | GET |
| SCR-003 | Booking | `/slots/{slotId}`, `/bookings` | GET, POST |
| BS-002 | SuccessSheet | — | — |
| SCR-004 | MyBookings | `/bookings` | GET |
| SCR-005 | BookingDetail | `/bookings/{bookingId}`, `/bookings/{bookingId}/cancel` | GET, POST |
| BS-003 | CancelSheet | `/bookings/{bookingId}/cancel` | POST |
| SCR-006 | Profile | `/profile` | GET, PATCH, DELETE |

---

## 5. Приоритеты и зависимости

```
Этап 0 (Инфраструктура) ────┐
                             ├──→ Этап 1 (Аутентификация) ──→ Этап 2 (Слоты) ──→ Этап 3 (Бронирование) ──→ Этап 4 (Мои записи) ──→ Этап 5 (Профиль)
                             │                                                                                                       │
                             └──→ Этап 6 (Уведомления) ←───────────────────────────────────────────────────────────────────────────────┘
                                                                                                         ↓
                                                                                          Этап 7 (Тестирование)
                                                                                                   ↓
                                                                                          Этап 8 (Production-деплой)
```

**Критический путь:** Этап 0 → 1 → 2 → 3 → 4 → 5 → 7 → 8  
**Параллельно:** Этап 6 (уведомления) после Этапа 3 (первое бронирование — запрос разрешения на push)

---

## 6. Критерии готовности MVP

- [ ] Регистрация и вход по SMS (SCR-001)
- [ ] Просмотр слотов на 7 дней с фильтрацией (SCR-002 + BS-001)
- [ ] Бронирование с выбором количества мест (SCR-003)
- [ ] Галочка ТБ для первой брони
- [ ] Push-напоминание за 24 часа
- [ ] Список «Мои записи» с деталями и отменой (SCR-004, SCR-005, BS-003)
- [ ] Оценка маршала после заезда
- [ ] Профиль с лояльностью (SCR-006)
- [ ] Отмена центром — статус `club_cancelled` + причина
- [ ] Обработка ошибок: слот полон, слот отменён, двойная броня, поздняя отмена
- [ ] PWA: Service Worker, manifest, push-уведомления
- [ ] Адаптивный дизайн mobile-first (тач-зоны ≥48pt, WCAG AA)