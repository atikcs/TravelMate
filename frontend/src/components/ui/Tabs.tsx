import {
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '../../lib/cx';

export interface TabItem {
  id: string;
  label: ReactNode;
  count?: number;
  icon?: LucideIcon;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  className?: string;
}

export function Tabs({ items, value, onChange, ariaLabel, className }: TabsProps) {
  const baseId = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === value),
  );

  const selectAt = (index: number) => {
    const next = items[index];
    if (!next) return;
    onChange(next.id);
    refs.current[index]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') nextIndex = (index + 1) % items.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    selectAt(nextIndex);
  };

  return (
    <div
      className={cx('tabs', className)}
      role="tablist"
      aria-label={ariaLabel ?? 'Tabs'}
      aria-orientation="horizontal"
    >
      {items.map((item, index) => {
        const selected = item.id === value;
        const Icon = item.icon;

        return (
          <button
            key={item.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            id={`${baseId}-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={index === activeIndex ? 0 : -1}
            className="tab"
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {Icon ? <Icon size={17} strokeWidth={2} aria-hidden="true" /> : null}
            <span>{item.label}</span>
            {item.count !== undefined ? <span className="tab-count">{item.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
