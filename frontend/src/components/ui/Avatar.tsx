import { useEffect, useState } from 'react';
import { cx } from '../../lib/cx';
import { initials } from '../../lib/format';

export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  /** Overrides the image/fallback accessible name; defaults to `name`. */
  alt?: string;
  className?: string;
}

export function Avatar({ name, src, size = 'md', alt, className }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  let toneSeed = 0;
  for (const char of name) toneSeed += char.codePointAt(0) ?? 0;
  const tone = toneSeed % 4;
  const showImage = Boolean(src) && !failed;
  const baseClass = cx('avatar', `avatar-${size}`, `avatar-tone-${tone}`, className);

  if (showImage) {
    return (
      <span className={baseClass}>
        <img
          src={src ?? undefined}
          alt={alt ?? name}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  return (
    <span className={baseClass} role="img" aria-label={alt ?? name}>
      <span aria-hidden="true">{initials(name)}</span>
    </span>
  );
}
