import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import styles from './TabBar.module.css';

const tabs = [
  { path: '/', label: 'Расписание', icon: '📅' },
  { path: '/my-bookings', label: 'Мои записи', icon: '📋' },
  { path: '/profile', label: 'Профиль', icon: '👤' },
];

export const TabBar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className={styles.tabBar} aria-label="Основная навигация">
      {tabs.map((tab) => {
        const isActive = location.pathname === tab.path;
        return (
          <button
            key={tab.path}
            className={`${styles.tab} ${isActive ? styles.active : ''}`}
            onClick={() => navigate(tab.path)}
            aria-current={isActive ? 'page' : undefined}
          >
            <span className={styles.icon}>{tab.icon}</span>
            <span className={styles.label}>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};