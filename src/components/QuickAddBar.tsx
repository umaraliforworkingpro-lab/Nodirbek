import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { CustomList, Priority, Recurrence, ViewId } from '../types';
import { cn, NEXT_RECURRENCE, RECURRENCE_META, TASK_EMOJIS, todayISO, tomorrowISO } from '../utils';
import { PRIORITY_INFO, PriorityMeter } from './PriorityMeter';

interface QuickAddBarProps {
  view: ViewId;
  lists: CustomList[];
  defaultDate?: string | null;
  onAdd: (input: {
    title: string;
    listId: string | null;
    dueDate: string | null;
    dueTime?: string | null;
    priority: Priority;
    recurrence?: Recurrence;
    important?: boolean;
    emoji?: string;
  }) => void;
}

const NEXT_PRIORITY: Record<Priority, Priority> = {
  normal: 'medium',
  medium: 'high',
  high: 'normal',
};

export function QuickAddBar({ view, lists, defaultDate, onAdd }: QuickAddBarProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('normal');
  const [recurrence, setRecurrence] = useState<Recurrence>('none');
  const [dueDate, setDueDate] = useState<string | null>(() => defaultDate ?? (view === 'today' ? todayISO() : null));
  const [dueTime, setDueTime] = useState<string>('');
  const [listId, setListId] = useState<string | null>(() => (view.startsWith('list:') ? view.slice(5) : null));
  const [emoji, setEmoji] = useState<string>('');
  const [showEmojis, setShowEmojis] = useState(false);
  const emojiWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showEmojis) return;
    const onDown = (e: MouseEvent) => {
      if (!emojiWrapRef.current?.contains(e.target as Node)) setShowEmojis(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowEmojis(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showEmojis]);

  useEffect(() => {
    if (defaultDate) setDueDate(defaultDate);
    else if (view === 'today') setDueDate(todayISO());
    else if (view === 'upcoming') setDueDate(tomorrowISO());
    else setDueDate(null);

    if (view.startsWith('list:')) setListId(view.slice(5));
    else setListId(null);

    setPriority(view === 'important' ? 'high' : 'normal');
  }, [view, defaultDate]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      title: title.trim(),
      listId,
      dueDate: dueDate ?? (recurrence !== 'none' ? todayISO() : null),
      dueTime: dueDate && dueTime ? dueTime : null,
      priority,
      recurrence,
      important: view === 'important' || priority === 'high',
      emoji: emoji || undefined,
    });
    setTitle('');
    setEmoji('');
    setDueTime('');
    setRecurrence('none');
    setShowEmojis(false);
    if (view !== 'important') setPriority('normal');
  }

  const today = todayISO();
  const tomorrow = tomorrowISO();

  return (
    <form
      onSubmit={handleSubmit}
      className="ui-card relative z-20 overflow-visible p-3 transition-all focus-within:border-indigo-500/50 focus-within:ring-2 focus-within:ring-indigo-500/15"
    >
      <div className="flex items-center gap-2">
        <div ref={emojiWrapRef} className="relative">
          <button
            type="button"
            onClick={() => setShowEmojis((v) => !v)}
            className="ui-btn-outline h-9 w-9 p-0 text-base"
            title="Выбрать эмодзи"
          >
            {emoji || '✨'}
          </button>
          {showEmojis && (
            <div className="animate-fade-up absolute left-0 top-11 z-30 grid w-60 grid-cols-6 gap-1 rounded-xl border border-zinc-200 bg-white p-2 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => {
                  setEmoji('');
                  setShowEmojis(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-md text-xs text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                title="Без эмодзи"
              >
                ✖️
              </button>
              {TASK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    setEmoji(em);
                    setShowEmojis(false);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-base hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  {em}
                </button>
              ))}
            </div>
          )}
        </div>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Что планируете сделать? (Enter — добавить)"
          className="h-9 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
        />

        <button type="submit" disabled={!title.trim()} className="ui-btn-primary h-9 px-4 text-xs sm:text-sm">
          <span>➕</span>
          <span className="hidden sm:inline">Добавить</span>
        </button>
      </div>

      {/* Options bar */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-zinc-200/80 pt-2.5 text-xs dark:border-zinc-800/80">
        <button
          type="button"
          onClick={() => setPriority(NEXT_PRIORITY[priority])}
          title={`Сложность / приоритет: ${PRIORITY_INFO[priority].shortDesc} (нажмите, чтобы сменить)`}
          className={cn(
            'ui-badge gap-1.5 cursor-pointer',
            priority === 'high'
              ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300'
              : priority === 'medium'
                ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300'
                : 'border-emerald-200/80 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300',
          )}
        >
          <PriorityMeter priority={priority} size="sm" />
          <span>{PRIORITY_INFO[priority].label}</span>
        </button>

        <button
          type="button"
          onClick={() => setDueDate(dueDate === today ? null : today)}
          className={cn(
            'ui-badge cursor-pointer',
            dueDate === today
              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
              : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400',
          )}
        >
          <span>☀️</span>
          <span>Сегодня</span>
        </button>

        <button
          type="button"
          onClick={() => setDueDate(dueDate === tomorrow ? null : tomorrow)}
          className={cn(
            'ui-badge cursor-pointer',
            dueDate === tomorrow
              ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
              : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400',
          )}
        >
          <span>📆</span>
          <span>Завтра</span>
        </button>

        <label className="ui-badge cursor-pointer border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          <span>📅</span>
          <input
            type="date"
            value={dueDate ?? ''}
            onChange={(e) => setDueDate(e.target.value || null)}
            className="w-24 cursor-pointer bg-transparent text-[11px] outline-none"
          />
        </label>

        {dueDate && (
          <label className="ui-badge cursor-pointer border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            <span>🕒</span>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-16 cursor-pointer bg-transparent text-[11px] outline-none"
            />
          </label>
        )}

        <button
          type="button"
          onClick={() => setRecurrence(NEXT_RECURRENCE[recurrence])}
          title={`Повторяемость: ${RECURRENCE_META[recurrence].label} (нажмите, чтобы сменить)`}
          className={cn(
            'ui-badge cursor-pointer',
            recurrence !== 'none'
              ? 'border-[var(--accent)]/40 bg-[var(--accent)]/12 text-[var(--accent)]'
              : 'border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400',
          )}
        >
          <span>🔁</span>
          <span>{RECURRENCE_META[recurrence].short}</span>
        </button>

        <select
          value={listId ?? ''}
          onChange={(e) => setListId(e.target.value || null)}
          className="ml-auto rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-700 outline-none focus:ring-1 focus:ring-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:focus:ring-zinc-300 cursor-pointer"
        >
          <option value="">📥 Входящие</option>
          {lists.map((l) => (
            <option key={l.id} value={l.id}>
              {l.emoji} {l.name}
            </option>
          ))}
        </select>
      </div>
    </form>
  );
}
