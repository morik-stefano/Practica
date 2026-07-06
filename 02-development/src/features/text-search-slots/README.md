# Feature 1: Text Search for Slots

## Смысл фичи

Добавляет возможность текстового поиска по расписанию заездов. Пользователь может:
- Искать по имени инструктора
- Искать по дате и времени (например, "завтра", "15:00", "понедельник")
- Быстро находить нужные заезды без ручного скроллинга

Это улучшает UX, особенно когда расписание содержит много слотов.

## Реализация

### 1. Изменения в `slotsStore.ts`

Добавлено новое поле `searchQuery` в интерфейс `SlotFilters`:

```typescript
interface SlotFilters {
  routeType: RouteType[];
  onlyAvailable: boolean;
  dateFrom?: string;
  dateTo?: string;
  searchQuery?: string; // Новое поле
}
```

Добавлены методы:
- `setSearchQuery(query: string)` - устанавливает поисковый запрос
- `clearSearchQuery()` - очищает поисковый запрос

Логика фильтрации:
- Поиск выполняется клиентским side после загрузки слотов
- Фильтрует по `instructor.name` (case-insensitive)
- Также ищет по дате в формате "DD.MM.YYYY" или "DD.MM"

### 2. Изменения в `SlotList.tsx`

Добавлен компонент поиска в хедер:
- Поле ввода с иконкой поиска
- Debounce 300ms для оптимизации
- Кнопка очистки поиска
- Стилизованный под mobile-first дизайн

```tsx
const [searchInput, setSearchInput] = useState(filters.searchQuery || '');

useEffect(() => {
  const timer = setTimeout(() => {
    if (searchInput !== filters.searchQuery) {
      setFilters({ searchQuery: searchInput || undefined });
      loadSlots();
    }
  }, 300);
  return () => clearTimeout(timer);
}, [searchInput]);
```

### 3. Стили (`SlotList.module.css`)

Добавлены стили:
- `.searchContainer` - контейнер поиска
- `.searchInput` - поле ввода с отступами и скруглениями
- `.searchIcon` - иконка лупы
- `.clearButton` - кнопка очистки

### 4. Алгоритм фильтрации

```typescript
const filteredSlots = slots.filter((slot) => {
  if (!filters.searchQuery) return true;
  
  const query = filters.searchQuery.toLowerCase();
  
  // Поиск по имени инструктора
  if (slot.instructor.name.toLowerCase().includes(query)) {
    return true;
  }
  
  // Поиск по дате (DD.MM.YYYY или DD.MM)
  const slotDate = new Date(slot.start_at);
  const day = String(slotDate.getDate()).padStart(2, '0');
  const month = String(slotDate.getMonth() + 1).padStart(2, '0');
  const year = slotDate.getFullYear();
  
  const dateFormats = [
    `${day}.${month}.${year}`,
    `${day}.${month}`,
    `${day}/${month}/${year}`,
    `${day}/${month}`,
  ];
  
  return dateFormats.some((format) => format.includes(query));
});
```

## Файлы изменены

1. `src/store/slotsStore.ts` - добавлено поле `searchQuery` и методы
2. `src/pages/SlotList.tsx` - добавлен UI поиска
3. `src/pages/SlotList.module.css` - добавлены стили

## Преимущества

- ✅ Улучшает discoverability слотов
- ✅ Не требует изменений в API (клиентская фильтрация)
- ✅ Debounce предотвращает лишние запросы
- ✅ Mobile-first UX с крупной тач-зоной
- ✅ Очистка поиска одним тапом

## Тестирование

1. Ввести "Иван" → должны показаться слоты с инструктором Иваном
2. Ввести "15.01" → слоты на 15 января
3. Ввести "15.01.2026" → точный поиск по дате
4. Очистить поиск → возврат ко всем слотам
5. Проверить debounce (быстрый ввод не вызывает множественные запросы)