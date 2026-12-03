import type { Task } from '../types';
import { plural, todayISO } from '../utils';

interface BentoStatsProps {
  tasks: Task[];
  viewTasks: Task[];
  isTodayView: boolean;
  onSelectView: (v: 'important' | 'upcoming' | 'completed' | 'stats') => void;
}

export function BentoStats({ tasks, viewTasks, isTodayView, onSelectView }: BentoStatsProps) {
  const today = todayISO();
  const scope = isTodayView ? tasks.filter((t) => t.dueDate && t.dueDate <= today) : viewTasks;
  const total = scope.length;
  const done = scope.filter((t) => t.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const inProgress = tasks.filter((t) => !t.done && t.status === 'in_progress').length;
  const highPrio = tasks.filter((t) => !t.done && t.important).length;
  const totalDone = tasks.filter((t) => t.done).length;

  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {/* Card 1: Completion Ring */}
      <button
        type="button"
        onClick={() => onSelectView('stats')}
        className="ui-card group relative overflow-hidden p-4 text-left transition-all hover:border-zinc-300 dark:hover:border-zinc-700 cursor-pointer"
      >
        <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-indigo-500/15 blur-2xl dark:bg-indigo-500/15" />
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              {isTodayView ? '🎯 План дня' : '📊 Прогресс списка'}
            </p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight tabular-nums">{pct}%</span>
              <span className="text-xs text-zinc-400 dark:text-zinc-500">
                {done}/{total}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
              {pct === 100 && total > 0 ? '🎉 Всё выполнено!' : total - done > 0 ? `Осталось дел: ${total - done}` : 'Добавьте планы'}
            </p>
          </div>
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center">
            <svg className="h-12 w-12 -rotate-90" viewBox="0 0 48 48">
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                className="text-zinc-100 dark:text-zinc-800"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke={pct === 100 && total > 0 ? '#10b981' : 'var(--accent)'}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="absolute text-sm">{pct === 100 && total > 0 ? '🏆' : '✨'}</span>
          </div>
        </div>
      </button>

      {/* Card 2: Priority & Focus */}
      <button
        type="button"
        onClick={() => onSelectView('important')}
        className="ui-card group relative overflow-hidden p-4 text-left transition-all hover:border-zinc-300 dark:hover:border-zinc-700 cursor-pointer"
      >
        <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-amber-500/18 blur-2xl dark:bg-amber-500/15" />
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">⚡ В фокусе</p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight tabular-nums">{highPrio}</span>
              <span className="text-xs text-zinc-400 dark:text-zinc-500">
                {plural(highPrio, 'важная', 'важные', 'важных')}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              {inProgress > 0 ? `🔥 В работе сейчас: ${inProgress}` : 'Нажмите, чтобы открыть'}
            </p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200/80 bg-zinc-50 text-base transition-transform group-hover:scale-105 dark:border-zinc-800 dark:bg-zinc-900">
            ⭐
          </span>
        </div>
      </button>

      {/* Card 3: Completed */}
      <button
        type="button"
        onClick={() => onSelectView('completed')}
        className="ui-card group relative overflow-hidden p-4 text-left transition-all hover:border-zinc-300 dark:hover:border-zinc-700 cursor-pointer"
      >
        <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-emerald-500/16 blur-2xl dark:bg-emerald-500/15" />
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">✅ Вычеркнуто</p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight tabular-nums">{totalDone}</span>
              <span className="text-xs text-zinc-400 dark:text-zinc-500">всего</span>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Отличный темп — продолжайте!
            </p>
          </div>
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200/80 bg-zinc-50 text-base transition-transform group-hover:scale-105 dark:border-zinc-800 dark:bg-zinc-900">
            🚀
          </span>
        </div>
      </button>
    </div>
  );
}
