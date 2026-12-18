import type { ReactNode } from 'react';
import { Compass, type LucideIcon } from 'lucide-react';
import { cx } from '../../lib/cx';

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** Heading level for the title so standalone states fit the page outline. */
  headingLevel?: 1 | 2 | 3 | 4;
}

export function EmptyState({
  icon: Icon = Compass,
  title,
  description,
  action,
  className,
  headingLevel = 3,
}: EmptyStateProps) {
  const Heading = headingLevel === 1 ? 'h1' : headingLevel === 4 ? 'h4' : headingLevel === 2 ? 'h2' : 'h3';
  return (
    <div className={cx('empty-state', className)}>
      <div className="empty-state-icon" aria-hidden="true">
        <Icon size={28} strokeWidth={1.7} />
      </div>
      <Heading className="empty-state-title">{title}</Heading>
      {description ? <p className="empty-state-desc">{description}</p> : null}
      {action ? <div className="empty-state-action">{action}</div> : null}
    </div>
  );
}
