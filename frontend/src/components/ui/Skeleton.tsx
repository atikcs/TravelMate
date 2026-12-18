import type { CSSProperties } from 'react';
import { cx } from '../../lib/cx';

export type SkeletonVariant = 'text' | 'card' | 'circle' | 'line';

export interface SkeletonProps {
  variant?: SkeletonVariant;
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  className?: string;
}

/** Decorative loading placeholder; pair with a status label or `aria-busy` on the region. */
export function Skeleton({ variant = 'text', width, height, className }: SkeletonProps) {
  return (
    <span
      className={cx('skeleton', `skeleton-${variant}`, className)}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
