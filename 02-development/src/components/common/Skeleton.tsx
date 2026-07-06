import React from 'react';
import styles from './Skeleton.module.css';

interface SkeletonProps {
  width?: string;
  height?: string;
  borderRadius?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = '20px',
  borderRadius = 'var(--radius-sm)',
}) => {
  return (
    <div
      className={styles.skeleton}
      style={{ width, height, borderRadius }}
      aria-hidden="true"
    />
  );
};

export const SlotCardSkeleton: React.FC = () => (
  <div className={styles.card}>
    <Skeleton height="24px" width="60%" />
    <Skeleton height="16px" width="40%" />
    <Skeleton height="16px" width="80%" />
    <Skeleton height="48px" width="100%" borderRadius="var(--radius-md)" />
  </div>
);

export const BookingCardSkeleton: React.FC = () => (
  <div className={styles.card}>
    <Skeleton height="20px" width="70%" />
    <Skeleton height="16px" width="50%" />
    <Skeleton height="16px" width="90%" />
  </div>
);
