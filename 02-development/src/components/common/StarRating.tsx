import React from 'react';
import styles from './StarRating.module.css';

interface StarRatingProps {
  value: number;
  onChange: (value: number) => void;
  max?: number;
}

export const StarRating: React.FC<StarRatingProps> = ({
  value,
  onChange,
  max = 5,
}) => {
  return (
    <div className={styles.starRating} role="radiogroup" aria-label="Оценка">
      {[...Array(max)].map((_, index) => {
        const starValue = index + 1;
        return (
          <button
            key={starValue}
            type="button"
            className={`${styles.star} ${starValue <= value ? styles.starActive : ''}`}
            onClick={() => onChange(starValue)}
            aria-label={`${starValue} звезд${starValue === 1 ? 'а' : starValue < 5 ? 'ы' : ''}`}
            aria-checked={starValue <= value}
            role="radio"
          >
            ★
          </button>
        );
      })}
    </div>
  );
};