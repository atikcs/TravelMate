import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';

export interface PageHeaderProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  align?: 'left' | 'center';
  className?: string;
}

/** Editorial page masthead. Renders the page's single `<h1>`. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  align = 'left',
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cx('page-header', align === 'center' && 'page-header-center', className)}
    >
      <div className="page-header-copy">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="display-lg page-header-title">{title}</h1>
        {description ? <p className="lede page-header-desc">{description}</p> : null}
      </div>
      {actions ? <div className="page-header-actions">{actions}</div> : null}
    </header>
  );
}
