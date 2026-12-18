import { Bus, TrainFront, type LucideIcon } from 'lucide-react';
import { normalizeMode } from './helpers';

const MODE_ICONS: Record<'Bus' | 'Train', LucideIcon> = {
  Bus,
  Train: TrainFront,
};

export interface ModeIconProps {
  mode: string;
  size?: number;
}

/** Bus or train glyph for a schedule/transport mode; decorative. */
export function ModeIcon({ mode, size = 17 }: ModeIconProps) {
  const Icon = MODE_ICONS[normalizeMode(mode)];
  return <Icon size={size} strokeWidth={1.9} aria-hidden="true" />;
}
