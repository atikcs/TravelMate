import { cx } from '../../lib/cx';

export interface BrandMarkProps {
  /** Pixel size of the square mark. Defaults to 40. */
  size?: number;
  className?: string;
}

/**
 * TravelMate compass-route mark: the same artwork as the favicon.
 * Decorative; pair it with the brand word or an aria-label on the home link.
 */
export function BrandMark({ size = 40, className }: BrandMarkProps) {
  return (
    <svg
      className={cx('brand-mark', className)}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="18" fill="#102820" />
      <circle
        cx="32"
        cy="32"
        r="21"
        stroke="#F7F2E8"
        strokeOpacity="0.18"
        strokeWidth="1.25"
        strokeDasharray="2 5"
        strokeLinecap="round"
      />
      <path
        d="M14 44C25 25 39 47 50 22"
        stroke="#DF5F3A"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="14" cy="44" r="5" fill="#F2B84B" stroke="#102820" strokeWidth="2" />
      <circle cx="50" cy="22" r="5" fill="#F7F2E8" stroke="#102820" strokeWidth="2" />
      <path
        d="M50 22v-8"
        stroke="#F7F2E8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}
