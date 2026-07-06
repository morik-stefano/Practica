import React from 'react';
import styles from './Stepper.module.css';

interface StepperProps {
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  label?: string;
}

export const Stepper: React.FC<StepperProps> = ({
  value,
  min = 1,
  max,
  onChange,
  label,
}) => {
  return (
    <div className={styles.stepper}>
      {label && <span className={styles.label}>{label}</span>}
      <div className={styles.controls}>
        <button
          className={styles.button}
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label="Уменьшить"
        >
          −
        </button>
        <span className={styles.value}>{value}</span>
        <button
          className={styles.button}
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label="Увеличить"
        >
          +
        </button>
      </div>
    </div>
  );
};