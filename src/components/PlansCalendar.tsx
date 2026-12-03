import { useMemo, useState } from 'react';
import type { Task } from '../types';
import { addDaysISO, cn, fromISODate, plural, toISODate, todayISO } from '../utils';

interface PlansCalendarProps {
  tasks: Task[];
  selectedDate: string | null;
  onSelectDate: (iso: string | null) => void;
}

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function PlansCalendar({ tasks, selectedDate, onSelectDate }: PlansCalendarProps) {
  const today = todayISO();
  const [month, setMonth] = useState(() => {
    const d = selectedDate ? fromISODate(selectedDate) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const statsByDate = useMemo(() => {
    const map = new Map<string, { total: number; open: number; overdue: boolean }>();
    for (const t of tasks) {
      if (!t.dueDate) continue;
      const cur = map.get(t.dueDate) ?? { total: 0, open: 0, overdue: false };
      cur.total++;
      if (!t.done) {
        cur.open++;
        if (t.dueDate < today) cur.overdue = true;
      }
      map.set(t.dueDate, cur);
    }
    return map;
  }, [tasks, today]);

  const firstISO = toISODate(month);
  // Monday = 0 ... Sunday = 6
  const startOffset = (month.getDay() + 6) % 7;
  const days = Array.from({ length: 42 }, (_, i) => addDaysISO(i - startOffset, firstISO));

  const monthTitleRaw = month.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
  const monthTitle = monthTitleRaw.charAt(0).toUpperCase() + monthTitleRaw.slice(1);

  const selectedStats = selectedDate ? statsByDate.get(selectedDate) : null;
  const selectedLabel = selectedDate
    ? (() => {
        const raw = fromISODate(selectedDate).toLocaleDateString('ru-RU', {
          weekday: 'short',
          day: 'numeric',
          month: 'long',
        });
        return raw.charAt(0).toUpperCase() + raw.slice(1);
      })()
    : null;

  return (
    <div className="ui-card p-4 sm:p-5">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-base">📆</span>
          <h3 className="text-sm font-semibold tracking-tight">{monthTitle}</h3>
        </div>
        <div className="flex items-center gap-1">
          {selectedDate && (
            <button
              type="button"
              onClick={() => onSelectDate(null)}
              className="ui-btn-outline h-7 px-2 text-xs"
            >
              Все даты
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              onSelectDate(today);
            }}
            className="ui-btn-outline h-7 px-2 text-xs"
          >
            Сегодня
          </button>
          <button
            type="button"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            className="ui-btn-outline h-7 w-7 p-0 text-xs"
            aria-label="Предыдущий месяц"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            className="ui-btn-outline h-7 w-7 p-0 text-xs"
            aria-label="Следующий месяц"
          >
            ›
          </button>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-zinc-400">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1">
            {w}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((iso) => {
          const d = fromISODate(iso);
          const inMonth = d.getMonth() === month.getMonth();
          const isToday = iso === today;
          const isSelected = iso === selectedDate;
          const st = statsByDate.get(iso);

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelectDate(isSelected ? null : iso)}
              className={cn(
                'relative flex h-9 flex-col items-center justify-center rounded-lg text-xs font-medium transition-all cursor-pointer',
                inMonth ? 'text-zinc-800 dark:text-zinc-200' : 'text-zinc-300 dark:text-zinc-600',
                isSelected
                  ? 'bg-zinc-900 !text-white shadow-sm dark:bg-zinc-100 dark:!text-zinc-950'
                  : isToday
                    ? 'border border-[var(--accent)]/60 bg-[var(--accent)]/10 font-bold text-[var(--accent)]'
                    : 'hover:bg-zinc-100 dark:hover:bg-zinc-800/80',
              )}
            >
              <span className="tabular-nums">{d.getDate()}</span>
              {st && (
                <span className="absolute bottom-1 flex items-center gap-0.5">
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      isSelected
                        ? 'bg-white dark:bg-zinc-950'
                        : st.overdue
                          ? 'bg-red-500'
                          : st.open > 0
                            ? 'bg-[var(--accent)]'
                            : 'bg-emerald-500',
                    )}
                  />
                  {st.total > 1 && (
                    <span
                      className={cn(
                        'h-1 w-1 rounded-full opacity-60',
                        isSelected ? 'bg-white dark:bg-zinc-950' : st.open > 0 ? 'bg-[var(--accent)]' : 'bg-emerald-500',
                      )}
                    />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer status strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200/80 pt-2.5 text-[11px] text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
        {selectedDate ? (
          <span>
            Выбрано: <strong className="font-semibold text-zinc-800 dark:text-zinc-200">{selectedLabel}</strong>
            {selectedStats
              ? ` · ${selectedStats.total} ${plural(selectedStats.total, 'план', 'плана', 'планов')}`
              : ' · планов пока нет'}
          </span>
        ) : (
          <span>Нажмите на любую дату, чтобы отфильтровать планы</span>
        )}
        <div className="flex items-center gap-2.5 text-[10px]">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" /> активные
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> готовые
          </span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500" /> просрочено
          </span>
        </div>
      </div>
    </div>
  );
}
