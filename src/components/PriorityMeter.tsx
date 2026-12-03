import type { Priority } from '../types';
import { cn } from '../utils';

interface PriorityMeterProps {
  priority: Priority;
  size?: 'sm' | 'md';
}

export const PRIORITY_INFO: Record<
  Priority,
  { emoji: string; label: string; shortDesc: string; level: 1 | 2 | 3; color: string; barClass: string }
> = {
  normal: {
    emoji: '🟢',
    label: 'Обычный',
    shortDesc: 'Лёгкие и повседневные дела',
    level: 1,
    color: '#10b981',
    barClass: 'bg-emerald-500',
  },
  medium: {
    emoji: '🟡',
    label: 'Средний',
    shortDesc: 'Требуют внимания и времени',
    level: 2,
    color: '#f59e0b',
    barClass: 'bg-amber-500',
  },
  high: {
    emoji: '🔴',
    label: 'Высокий',
    shortDesc: 'Сложные и самые важные планы',
    level: 3,
    color: '#ef4444',
    barClass: 'bg-red-500',
  },
};

/** 3-step ascending visual meter so task difficulty/priority is obvious at a glance */
export function PriorityMeter({ priority, size = 'sm' }: PriorityMeterProps) {
  const { level, barClass } = PRIORITY_INFO[priority];
  const heights = size === 'md' ? ['h-2', 'h-3', 'h-4'] : ['h-1.5', 'h-2.5', 'h-3.5'];
  const width = size === 'md' ? 'w-1.5' : 'w-1';

  return (
    <span className="inline-flex items-end gap-[2px]" aria-hidden="true">
      {heights.map((h, i) => (
        <span
          key={i}
          className={cn(
            'rounded-xs transition-colors',
            width,
            h,
            i < level ? barClass : 'bg-zinc-200 dark:bg-zinc-700/80',
          )}
        />
      ))}
    </span>
  );
}
