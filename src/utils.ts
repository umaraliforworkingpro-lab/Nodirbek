import type { AccentId, Recurrence } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function tomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toISODate(d);
}

export function addDaysISO(days: number, baseISO?: string): string {
  const d = baseISO ? fromISODate(baseISO) : new Date();
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function nextRecurrenceDate(recurrence: Recurrence, baseISO: string | null): string {
  const today = todayISO();
  const base = baseISO && baseISO >= today ? baseISO : today;
  if (recurrence === 'daily') return addDaysISO(1, base);
  if (recurrence === 'weekly') return addDaysISO(7, base);
  if (recurrence === 'weekdays') {
    let next = addDaysISO(1, base);
    while ([0, 6].includes(fromISODate(next).getDay())) {
      next = addDaysISO(1, next);
    }
    return next;
  }
  return addDaysISO(1, base);
}

export function formatDueDate(iso: string): { label: string; overdue: boolean; isToday: boolean } {
  const today = todayISO();
  const tomorrow = tomorrowISO();
  if (iso === today) return { label: 'Сегодня', overdue: false, isToday: true };
  if (iso === tomorrow) return { label: 'Завтра', overdue: false, isToday: false };
  const date = fromISODate(iso);
  const label = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  return { label, overdue: iso < today, isToday: false };
}

export function formatTodayHeader(): string {
  const s = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Russian plural helper: plural(n, 'день', 'дня', 'дней') */
export function plural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

export function getGreeting(): { emoji: string; text: string } {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return { emoji: '🌅', text: 'Доброе утро' };
  if (h >= 12 && h < 18) return { emoji: '☀️', text: 'Добрый день' };
  if (h >= 18 && h < 23) return { emoji: '🌆', text: 'Добрый вечер' };
  return { emoji: '🌙', text: 'Доброй ночи' };
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const LIST_EMOJIS = ['💼', '🏠', '📚', '🛒', '🏋️', '🎯', '🚀', '💡', '🎨', '💰', '✈️', '🎵', '🌿', '🛠️', '📌', '❤️'];
export const TASK_EMOJIS = ['📝', '🔥', '📞', '💻', '🏃', '🛒', '📖', '✉️', '🧹', '💊', '🎁', '⭐', '🎯', '🚀', '☕', '💡'];
export const LIST_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9', '#8b5cf6', '#ef4444', '#71717a'];

export const RECURRENCE_META: Record<Recurrence, { label: string; short: string }> = {
  none: { label: 'Без повтора', short: 'Повтор' },
  daily: { label: 'Каждый день', short: 'Ежедневно' },
  weekdays: { label: 'По будням', short: 'Будни' },
  weekly: { label: 'Раз в неделю', short: 'Еженедельно' },
};

export const NEXT_RECURRENCE: Record<Recurrence, Recurrence> = {
  none: 'daily',
  daily: 'weekdays',
  weekdays: 'weekly',
  weekly: 'none',
};

export const ACCENTS: Record<
  AccentId,
  { emoji: string; label: string; main: string; light: string; glow: string; gradient: string }
> = {
  indigo: {
    emoji: '💜',
    label: 'Индиго',
    main: '#6366f1',
    light: '#818cf8',
    glow: '99 102 241',
    gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
  },
  emerald: {
    emoji: '💚',
    label: 'Изумруд',
    main: '#10b981',
    light: '#34d399',
    glow: '16 185 129',
    gradient: 'linear-gradient(135deg, #10b981, #14b8a6)',
  },
  amber: {
    emoji: '🧡',
    label: 'Янтарь',
    main: '#f59e0b',
    light: '#fbbf24',
    glow: '245 158 11',
    gradient: 'linear-gradient(135deg, #f59e0b, #f97316)',
  },
  rose: {
    emoji: '🩷',
    label: 'Розовый',
    main: '#f43f5e',
    light: '#fb7185',
    glow: '244 63 94',
    gradient: 'linear-gradient(135deg, #f43f5e, #ec4899)',
  },
  zinc: {
    emoji: '🖤',
    label: 'Монохром',
    main: '#52525b',
    light: '#a1a1aa',
    glow: '113 113 122',
    gradient: 'linear-gradient(135deg, #3f3f46, #71717a)',
  },
};
