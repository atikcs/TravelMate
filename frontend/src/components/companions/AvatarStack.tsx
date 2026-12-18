import { UserRound } from 'lucide-react';
import { cx } from '../../lib/cx';
import { Avatar } from '../ui/Avatar';

export interface AvatarStackProps {
  /** Total travellers to represent. */
  count: number;
  /** Known names (e.g. member emails); shown as initials instead of generic silhouettes. */
  names?: string[];
  /** Maximum avatars before collapsing into a "+N" bubble. */
  max?: number;
  label?: string;
  className?: string;
}

/** Overlapping avatars for a crew, with a "+N" overflow bubble. Decorative group label via role="img". */
export function AvatarStack({ count, names, max = 4, label, className }: AvatarStackProps) {
  const total = names && names.length > 0 ? names.length : count;
  const shown = Math.min(total, max);
  const extra = total - shown;
  const accessibleLabel = label ?? `${total} traveller${total === 1 ? '' : 's'}`;

  return (
    <div className={cx('companions-stack', className)} role="img" aria-label={accessibleLabel}>
      {Array.from({ length: shown }, (_, index) => {
        const name = names?.[index];
        if (name) {
          return (
            <Avatar
              key={`${name}-${index}`}
              name={name}
              size="sm"
              className="companions-stack-item"
            />
          );
        }
        return (
          <span
            key={index}
            className={`avatar avatar-sm avatar-tone-${index % 4} companions-stack-item`}
            aria-hidden="true"
          >
            <UserRound size={14} strokeWidth={2} />
          </span>
        );
      })}
      {extra > 0 ? (
        <span className="companions-stack-item companions-stack-more" aria-hidden="true">
          +{extra}
        </span>
      ) : null}
    </div>
  );
}
