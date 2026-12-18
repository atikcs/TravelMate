import { LoaderCircle } from 'lucide-react';
import { cx } from '../../lib/cx';
import { BrandMark } from './BrandMark';

export interface PageLoaderProps {
  label?: string;
  className?: string;
}

/** Full-height branded fallback for Suspense and session checks. */
export function PageLoader({ label = 'Loading your journey', className }: PageLoaderProps) {
  return (
    <div className={cx('page-loader', className)} role="status" aria-live="polite">
      <BrandMark size={60} className="page-loader-mark" />
      <p className="page-loader-label">
        <LoaderCircle className="spinner" size={16} strokeWidth={2.2} aria-hidden="true" />
        {label}
      </p>
    </div>
  );
}
