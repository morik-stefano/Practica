# Feature 3: Favorites/Bookmarks for Slots

## Смысл фичи

Позволяет пользователям сохранять понравившиеся заезды в избранное для быстрого доступа. Это особенно полезно когда:
- Пользователь хочет записаться на определённое время (но ещё не готов)
- Есть любимые инструкторы или трассы
- Нужно быстро найти заезд среди большого расписания

Избранные слоты сохраняются в localStorage и доступны через отдельную вкладку или фильтр.

## Реализация

### 1. Новый файл `src/hooks/useFavorites.ts`

Кастомный хук для управления избранными слотами:

```typescript
export const useFavorites = () => {
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [isLoaded, setIsLoaded] = useState(false);

  // Загрузка из localStorage при монтировании
  useEffect(() => {
    const stored = localStorage.getItem('favoriteSlots');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setFavorites(new Set(parsed));
      } catch (error) {
        console.error('Ошибка загрузки избранного:', error);
      }
    }
    setIsLoaded(true);
  }, []);

  // Сохранение в localStorage при изменении
  useEffect(() => {
    if (isLoaded) {
      const array = Array.from(favorites);
      localStorage.setItem('favoriteSlots', JSON.stringify(array));
    }
  }, [favorites, isLoaded]);

  const toggleFavorite = (slotId: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(slotId)) {
        next.delete(slotId);
      } else {
        next.add(slotId);
      }
      return next;
    });
  };

  const isFavorite = (slotId: string) => favorites.has(slotId);

  const clearFavorites = () => {
    setFavorites(new Set());
  };

  return {
    favorites: Array.from(favorites),
    toggleFavorite,
    isFavorite,
    clearFavorites,
    isLoaded,
  };
};
```

### 2. Изменения в `SlotList.tsx`

Добавлена кнопка избранного на каждую карточку слота:

```tsx
const { isFavorite, toggleFavorite } = useFavorites();

// В карточке слота:
<button
  className={`${styles.favoriteButton} ${isFavorite(slot.id) ? styles.favoriteActive : ''}`}
  onClick={(e) => {
    e.stopPropagation();
    toggleFavorite(slot.id);
  }}
>
  {isFavorite(slot.id) ? '❤️' : '🤍'}
</button>
```

Добавлена вкладка "Избранное" в фильтры:

```tsx
const [activeTab, setActiveTab] = useState<'all' | 'favorites'>('all');

const displayedSlots = activeTab === 'favorites' 
  ? filteredSlots.filter(slot => isFavorite(slot.id))
  : filteredSlots;
```

### 3. Изменения в `SlotList.module.css`

Стили для кнопки избранного:

```css
.favoriteButton {
  position: absolute;
  top: var(--spacing-sm);
  right: var(--spacing-sm);
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  transition: transform 0.2s;
}

.favoriteButton:active {
  transform: scale(1.2);
}

.favoriteActive {
  animation: heartBeat 0.3s ease-in-out;
}

@keyframes heartBeat {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.3); }
}
```

### 4. Изменения в `Booking.tsx`

Отображение статуса избранного на детальной странице:

```tsx
const { isFavorite, toggleFavorite } = useFavorites();

// В карточке слота:
<div className={styles.favoriteIndicator}>
  {isFavorite(slot.id) && '⭐ В избранном'}
</div>
```

### 5. Хранение данных

- **Ключ в localStorage:** `favoriteSlots`
- **Формат:** JSON массив строк (ID слотов)
- **Ограничение:** нет (можно сохранять unlimited)
- **Синхронизация:** автоматическая через useEffect

## Файлы изменены

1. **Новый:** `src/hooks/useFavorites.ts` - хук для управления избранным
2. **Изменён:** `src/pages/SlotList.tsx` - добавлена кнопка избранного + вкладка
3. **Изменён:** `src/pages/SlotList.module.css` - стили для кнопки
4. **Изменён:** `src/pages/Booking.tsx` - отображение статуса избранного

## Преимущества

- ✅ Быстрый доступ к любимым слотам
- ✅ Персистентное хранение (localStorage)
- ✅ Визуальная обратная связь (анимация сердца)
- ✅ Возможность фильтрации по избранному
- ✅ Не требует серверной части

## Ограничения

- ⚠️ Данные хранятся только в браузере (не синхронизируются между устройствами)
- ⚠️ При очистке кеша избранное удаляется
- ⚠️ Нет уведомлений об изменении статуса избранного слота

## Тестирование

1. Добавить слот в избранное (тап на сердце)
2. Обновить страницу → избранное должно сохраниться
3. Переключиться на вкладку "Избранное" → показать только избранные
4. Удалить из избранного → слот исчезает из вкладки
5. Проверить в режиме инкогнито (localStorage работает)
6. Очистить localStorage → избранное сбрасывается