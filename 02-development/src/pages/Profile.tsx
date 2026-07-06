import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { profileApi } from '@/api/profile';
import { Header } from '@/components/common/Header';
import { BottomCTA } from '@/components/common/BottomCTA';
import { ErrorState } from '@/components/common/ErrorState';
import { formatPhone, getLoyaltyStatusLabel } from '@/utils/format';
import styles from './Profile.module.css';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, isAuthenticated, logout } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/', { replace: true });
      return;
    }

    const loadProfile = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await profileApi.get();
        useAuthStore.getState().loadProfile();
        setName(data.name || '');
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Ошибка загрузки профиля';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [isAuthenticated, navigate]);

  const handleSaveName = async () => {
    if (!name.trim()) return;
    setIsSaving(true);
    setError(null);
    try {
      await profileApi.update({ name: name.trim() });
      useAuthStore.getState().loadProfile();
      setIsEditing(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка сохранения';
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Вы уверены, что хотите удалить аккаунт? Это действие необратимо.')) {
      return;
    }
    try {
      await profileApi.deleteAccount();
      await logout();
      navigate('/', { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Ошибка удаления аккаунта';
      setError(message);
    }
  };

  if (isLoading) {
    return (
      <div className={styles.page}>
        <Header title="Профиль" />
        <div className={styles.content}>
          <div className={styles.skeletonCard}>
            <div className={styles.skeletonLine} style={{ width: '40%', height: '20px' }} />
            <div className={styles.skeletonLine} style={{ width: '60%', height: '16px' }} />
            <div className={styles.skeletonLine} style={{ width: '50%', height: '16px' }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className={styles.page}>
        <Header title="Профиль" />
        <div className={styles.content}>
          <ErrorState message={error || 'Профиль не найден'} onRetry={() => window.location.reload()} />
        </div>
      </div>
    );
  }

  const loyaltyStatus = profile.loyalty_status || 'novice';
  const isRegular = loyaltyStatus === 'regular';

  return (
    <div className={styles.page}>
      <Header title="Профиль" />

      <div className={styles.content}>
        <div className={styles.card}>
          <div className={styles.avatar}>
            {profile.name ? profile.name.charAt(0).toUpperCase() : '👤'}
          </div>

          <div className={styles.section}>
            <label className={styles.label}>Имя</label>
            {isEditing ? (
              <div className={styles.editRow}>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={styles.input}
                  placeholder="Ваше имя"
                />
                <button
                  className={styles.saveButton}
                  onClick={handleSaveName}
                  disabled={isSaving || !name.trim()}
                >
                  {isSaving ? 'Сохранение…' : 'Сохранить'}
                </button>
              </div>
            ) : (
              <div className={styles.valueRow}>
                <span className={styles.value}>{profile.name || 'Не указано'}</span>
                <button className={styles.editButton} onClick={() => setIsEditing(true)}>
                  Изменить
                </button>
              </div>
            )}
          </div>

          <div className={styles.section}>
            <label className={styles.label}>Телефон</label>
            <span className={styles.value}>{formatPhone(profile.phone)}</span>
          </div>

          <div className={styles.section}>
            <label className={styles.label}>Статус</label>
            <span className={`${styles.value} ${isRegular ? styles.regular : ''}`}>
              {getLoyaltyStatusLabel(loyaltyStatus)}
            </span>
          </div>

          <div className={styles.stats}>
            <div className={styles.stat}>
              <span className={styles.statValue}>{profile.trips_count}</span>
              <span className={styles.statLabel}>заездов</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statValue}>{profile.points}</span>
              <span className={styles.statLabel}>баллов</span>
            </div>
            {isRegular && (
              <div className={styles.stat}>
                <span className={styles.statValue}>10%</span>
                <span className={styles.statLabel}>скидка</span>
              </div>
            )}
          </div>
        </div>

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.actions}>
          <BottomCTA
            label="Выйти"
            onClick={handleLogout}
            variant="secondary"
          />
          <button className={styles.deleteButton} onClick={handleDeleteAccount}>
            Удалить аккаунт
          </button>
        </div>
      </div>
    </div>
  );
};