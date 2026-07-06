import React from 'react';
import styles from './BottomCTA.module.css';

interface BottomCTAProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'danger' | 'secondary';
}

export const BottomCTA: React.FC<BottomCTAProps> = ({
  label,
  onClick,
  disabled = false,
  loading = false,
  variant = 'primary',
}) => {
  return (
    <div className={styles.wrapper}>
      <button
        className={`${styles.button} ${styles[variant]}`}
        onClick={onClick}
        disabled={disabled || loading}
        aria-busy={loading}
      >
        {loading ? 'Загрузка…' : label}
      </button>
    </div>
  );
};