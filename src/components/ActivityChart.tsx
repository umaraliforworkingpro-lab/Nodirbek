import { useMemo, useState } from 'react';
import type { CustomList, Priority, Task } from '../types';
import { addDaysISO, cn, plural, todayISO } from '../utils';
import { PRIORITY_INFO, PriorityMeter } from './PriorityMeter';

interface DayPoint {
  iso: string;
  shortLabel: string;
  fullLabel: string;
  count: number;
  isToday: boolean;
}

function buildDays(history: Record<string, number>, countDays: number): DayPoint[] {
  const today = todayISO();
  const points: DayPoint[] = [];
  for (let i = countDays - 1; i >= 0; i--) {
    const iso = addDaysISO(-i);
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const shortLabel =
      iso === today
        ? 'Сег'
        : countDays <= 7
          ? date.toLocaleDateString('ru-RU', { weekday: 'short' })
          : String(d);
    const rawFull = date.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });
    const fullLabel = rawFull.charAt(0).toUpperCase() + rawFull.slice(1);
    points.push({
      iso,
      shortLabel,
      fullLabel,
      count: history[iso] ?? 0,
      isToday: iso === today,
    });
  }
  return points;
}

function calcStreak(history: Record<string, number>): number {
  let streak = 0;
  const todayCount = history[todayISO()] ?? 0;
  const startOffset = todayCount > 0 ? 0 : 1;
  for (let i = startOffset; i < 365; i++) {
    const iso = addDaysISO(-i);
    if ((history[iso] ?? 0) > 0) streak++;
    else break;
  }
  return streak;
}

function getMotivation(
  todayCount: number,
  dailyGoal: number,
  streak: number,
): { emoji: string; text: string; reachedGoal: boolean } {
  if (todayCount >= dailyGoal && dailyGoal > 0) {
    return {
      emoji: '🏆',
      text: `Цель дня выполнена (${todayCount} из ${dailyGoal}) — отличный результат!`,
      reachedGoal: true,
    };
  }
  if (todayCount === 0) {
    return {
      emoji: '🌱',
      text:
        streak > 0
          ? `Выполните 1 план сегодня, чтобы продлить серию (${streak} ${plural(streak, 'день', 'дня', 'дней')})!`
          : `Цель на сегодня: ${dailyGoal} ${plural(dailyGoal, 'план', 'плана', 'планов')}. Вычеркните первый!`,
      reachedGoal: false,
    };
  }
  const left = dailyGoal - todayCount;
  return {
    emoji: '🔥',
    text: `Готово ${todayCount} из ${dailyGoal} — осталось всего ${left} ${plural(left, 'план', 'плана', 'планов')} до цели дня!`,
    reachedGoal: false,
  };
}

/** Circular multi-segment progress donut (%) placed right alongside the bar chart */
export function ProgressDonutCard({
  tasks,
  defaultScope = 'today',
}: {
  tasks: Task[];
  defaultScope?: 'today' | 'all';
}) {
  const [scope, setScope] = useState<'today' | 'all'>(defaultScope);
  const today = todayISO();

  const list = useMemo(
    () => (scope === 'today' ? tasks.filter((t) => t.dueDate !== null && t.dueDate <= today) : tasks),
    [tasks, scope, today],
  );

  const total = list.length;
  const done = list.filter((t) => t.done).length;
  const inProgress = list.filter((t) => !t.done && t.status === 'in_progress').length;
  const todo = Math.max(0, total - done - inProgress);

  const donePct = total ? Math.round((done / total) * 100) : 0;
  const inProgPct = total ? Math.round((inProgress / total) * 100) : 0;

  const r = 42;
  const circ = 2 * Math.PI * r;
  const doneLen = total ? (done / total) * circ : 0;
  const inProgLen = total ? (inProgress / total) * circ : 0;

  return (
    <div className="ui-card relative flex flex-col justify-between p-4 sm:p-5">
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
        <div className="absolute -bottom-10 -right-10 h-28 w-28 rounded-full bg-emerald-500/10 blur-2xl dark:bg-emerald-500/15" />
      </div>

      {/* Header + Scope toggle */}
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-base">🎯</span>
          <h3 className="text-sm font-semibold tracking-tight">Прогресс</h3>
        </div>
        <div className="inline-flex rounded-lg border border-zinc-300/75 bg-zinc-100 p-0.5 text-[11px] dark:border-zinc-800 dark:bg-zinc-900">
          {(
            [
              ['today', 'День'],
              ['all', 'Все'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setScope(id)}
              className={cn(
                'rounded-md px-2 py-0.5 font-medium transition cursor-pointer',
                scope === id
                  ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Donut SVG */}
      <div className="relative my-3 flex flex-col items-center justify-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <svg className="h-28 w-28 -rotate-90" viewBox="0 0 104 104">
            {/* Background track */}
            <circle
              cx="52"
              cy="52"
              r={r}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              className="text-zinc-100 dark:text-zinc-800"
            />
            {/* In-progress segment (indigo) */}
            {inProgLen > 0 && (
              <circle
                cx="52"
                cy="52"
                r={r}
                fill="none"
                stroke="#6366f1"
                strokeWidth="10"
                strokeDasharray={`${inProgLen} ${circ}`}
                strokeDashoffset={-doneLen}
                strokeLinecap="butt"
                className="transition-all duration-500 ease-out"
              />
            )}
            {/* Completed segment (emerald) */}
            {doneLen > 0 && (
              <circle
                cx="52"
                cy="52"
                r={r}
                fill="none"
                stroke="#10b981"
                strokeWidth="10"
                strokeDasharray={`${doneLen} ${circ}`}
                strokeLinecap={donePct === 100 ? 'butt' : 'round'}
                className="transition-all duration-500 ease-out"
              />
            )}
          </svg>
          <div className="absolute flex flex-col items-center text-center">
            <span className="text-2xl font-bold leading-none tracking-tight tabular-nums">
              {donePct}%
            </span>
            <span className="mt-1 text-[10px] font-medium text-zinc-400">
              {done}/{total} готово
            </span>
          </div>
        </div>
      </div>

      {/* Clean breakdown legend */}
      <div className="relative grid grid-cols-3 gap-1.5 border-t border-zinc-200/80 pt-2.5 text-center text-[11px] dark:border-zinc-800/80">
        <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/70 px-1 py-1 dark:border-transparent dark:bg-emerald-500/10">
          <div className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">{done}</div>
          <div className="text-[10px] text-zinc-600 dark:text-zinc-400">✅ Готово</div>
        </div>
        <div className="rounded-lg border border-indigo-200/70 bg-indigo-50/70 px-1 py-1 dark:border-transparent dark:bg-indigo-500/10">
          <div className="font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
            {inProgress}
            {inProgPct > 0 && <span className="ml-0.5 text-[9px] font-normal opacity-75">({inProgPct}%)</span>}
          </div>
          <div className="text-[10px] text-zinc-600 dark:text-zinc-400">⚡ В работе</div>
        </div>
        <div className="rounded-lg border border-zinc-200/90 bg-zinc-100/80 px-1 py-1 dark:border-transparent dark:bg-zinc-800/60">
          <div className="font-bold tabular-nums text-zinc-700 dark:text-zinc-300">{todo}</div>
          <div className="text-[10px] text-zinc-600 dark:text-zinc-400">📝 Осталось</div>
        </div>
      </div>
    </div>
  );
}

interface ActivityChartProps {
  history: Record<string, number>;
  tasks: Task[];
  dailyGoal: number;
  compact?: boolean;
  onOpenStats?: () => void;
}

export function ActivityChart({ history, tasks, dailyGoal, compact = false, onOpenStats }: ActivityChartProps) {
  const [range, setRange] = useState<7 | 14>(7);
  const [hovered, setHovered] = useState<string | null>(null);

  const days = useMemo(() => buildDays(history, compact ? 7 : range), [history, compact, range]);
  const maxVal = Math.max(4, dailyGoal, ...days.map((d) => d.count));
  const todayCount = history[todayISO()] ?? 0;
  const streak = useMemo(() => calcStreak(history), [history]);
  const motivation = getMotivation(todayCount, dailyGoal, streak);

  const goalPct = Math.min(100, Math.round((dailyGoal / maxVal) * 100));

  return (
    <div className={cn('grid grid-cols-1 gap-3', compact ? 'lg:grid-cols-[1fr_235px]' : 'lg:grid-cols-[1fr_270px]')}>
      {/* Left: 7/14-day Bar Chart */}
      <div className="ui-card relative flex flex-col justify-between p-4 sm:p-5">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
          <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-indigo-500/8 blur-3xl dark:bg-indigo-500/12" />
        </div>

        {/* Header */}
        <div className="relative flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base">📈</span>
              <h3 className="text-sm font-semibold tracking-tight">
                {compact ? 'Активность за 7 дней' : `Динамика выполненных планов (${range} дн.)`}
              </h3>
              {streak > 0 && (
                <span className="ui-badge border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                  🔥 {streak} {plural(streak, 'день', 'дня', 'дней')}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {motivation.emoji} {motivation.text}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {!compact ? (
              <div className="inline-flex rounded-lg border border-zinc-200/80 bg-zinc-100/70 p-0.5 text-[11px] dark:border-zinc-800 dark:bg-zinc-900">
                {([7, 14] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={cn(
                      'rounded-md px-2 py-0.5 font-medium transition cursor-pointer',
                      range === r
                        ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400',
                    )}
                  >
                    {r} дн.
                  </button>
                ))}
              </div>
            ) : (
              onOpenStats && (
                <button
                  type="button"
                  onClick={onOpenStats}
                  className="ui-btn-ghost h-7 px-2 text-xs text-zinc-500"
                >
                  Подробнее →
                </button>
              )
            )}
          </div>
        </div>

        {/* Bar chart area */}
        <div className={cn('relative mt-5', compact ? 'h-32' : 'h-48')}>
          {/* Horizontal guide lines */}
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between">
            {[0, 1, 2].map((i) => (
              <div key={i} className="border-t border-dashed border-zinc-200/70 dark:border-zinc-800/80" />
            ))}
          </div>

          {/* Daily Goal line */}
          {dailyGoal > 0 && (
            <div
              className="pointer-events-none absolute inset-x-0 z-10 flex items-center transition-all duration-500"
              style={{ bottom: `calc(1.5rem + (100% - 1.5rem) * ${goalPct / 100})` }}
            >
              <div className="w-full border-t border-dashed border-amber-500/60 dark:border-amber-400/50" />
              <span className="ml-1 shrink-0 rounded bg-amber-50/95 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                🏆 {dailyGoal}
              </span>
            </div>
          )}

          {/* Bars */}
          <div className="relative z-10 flex h-full items-end gap-1.5 sm:gap-2.5">
            {days.map((day, idx) => {
              const heightPct = day.count > 0 ? Math.max(10, Math.round((day.count / maxVal) * 100)) : 4;
              const isHover = hovered === day.iso;
              const tooltipAlign = idx === 0 ? 'left-0' : idx === days.length - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2';
              return (
                <div
                  key={day.iso}
                  onMouseEnter={() => setHovered(day.iso)}
                  onMouseLeave={() => setHovered(null)}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end"
                >
                  {isHover && (
                    <div
                      className={cn(
                        'animate-fade-up pointer-events-none absolute -top-9 z-20 whitespace-nowrap rounded-lg border border-zinc-200 bg-zinc-950 px-2.5 py-1 text-[11px] font-medium text-white shadow-lg dark:border-zinc-700 dark:bg-zinc-100 dark:text-zinc-950',
                        tooltipAlign,
                      )}
                    >
                      {day.fullLabel}: <strong>{day.count}</strong> ✅
                    </div>
                  )}

                  <span
                    className={cn(
                      'mb-1 text-[11px] font-semibold tabular-nums transition-opacity',
                      day.isToday
                        ? 'font-bold'
                        : day.count > 0
                          ? 'text-zinc-500 opacity-80 group-hover:opacity-100 dark:text-zinc-400'
                          : 'text-zinc-300 dark:text-zinc-700',
                    )}
                    style={day.isToday ? { color: 'var(--accent)' } : undefined}
                  >
                    {day.count > 0 ? day.count : '·'}
                  </span>

                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      className={cn(
                        'w-full max-w-10 rounded-t-lg transition-all duration-500 ease-out',
                        day.isToday
                          ? 'shadow-sm'
                          : day.count > 0
                            ? 'bg-zinc-900/80 group-hover:opacity-90 dark:bg-zinc-200/85'
                            : 'bg-zinc-200/60 dark:bg-zinc-800/70',
                      )}
                      style={{
                        height: `${heightPct}%`,
                        background: day.isToday
                          ? motivation.reachedGoal
                            ? 'linear-gradient(180deg, #34d399, #10b981)'
                            : 'var(--accent-grad)'
                          : undefined,
                      }}
                    />
                  </div>

                  <span
                    className={cn(
                      'mt-1.5 text-[11px] capitalize',
                      day.isToday ? 'font-bold' : 'text-zinc-400 dark:text-zinc-500',
                    )}
                    style={day.isToday ? { color: 'var(--accent)' } : undefined}
                  >
                    {day.shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Circular Percentage Donut Chart */}
      <ProgressDonutCard tasks={tasks} defaultScope={compact ? 'today' : 'all'} />
    </div>
  );
}

interface StatsViewProps {
  tasks: Task[];
  lists: CustomList[];
  history: Record<string, number>;
  dailyGoal: number;
  onResetHistory: () => void;
}

export function StatsView({ tasks, lists, history, dailyGoal, onResetHistory }: StatsViewProps) {
  const last7 = useMemo(() => buildDays(history, 7), [history]);
  const weekTotal = last7.reduce((s, d) => s + d.count, 0);
  const streak = useMemo(() => calcStreak(history), [history]);
  const bestDay = useMemo(() => Math.max(0, ...Object.values(history)), [history]);
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.done).length;
  const doneRate = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const listStats = useMemo(() => {
    const groups = [
      { id: '__inbox', emoji: '📥', name: 'Входящие', color: '#71717a', items: tasks.filter((t) => t.listId === null) },
      ...lists.map((l) => ({
        id: l.id,
        emoji: l.emoji,
        name: l.name,
        color: l.color,
        items: tasks.filter((t) => t.listId === l.id),
      })),
    ].filter((g) => g.items.length > 0);

    return groups.map((g) => {
      const done = g.items.filter((t) => t.done).length;
      return { ...g, total: g.items.length, done, pct: Math.round((done / g.items.length) * 100) };
    });
  }, [tasks, lists]);

  const difficultyStats = useMemo(() => {
    const order: Priority[] = ['high', 'medium', 'normal'];
    return order.map((key) => {
      const meta = PRIORITY_INFO[key];
      const items = tasks.filter((t) => t.priority === key);
      const done = items.filter((t) => t.done).length;
      const left = items.length - done;
      const pct = items.length ? Math.round((done / items.length) * 100) : 0;
      const sharePct = totalTasks ? Math.round((items.length / totalTasks) * 100) : 0;
      return { key, ...meta, total: items.length, done, left, pct, sharePct };
    });
  }, [tasks, totalTasks]);

  return (
    <div className="space-y-6">
      {/* Top 4 KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="ui-card p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">🔥 Серия</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">
            {streak} {plural(streak, 'день', 'дня', 'дней')}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-400">подряд с выполненными делами</p>
        </div>
        <div className="ui-card p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">📅 За 7 дней</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">{weekTotal}</p>
          <p className="mt-0.5 text-[11px] text-zinc-400">вычеркнутых планов</p>
        </div>
        <div className="ui-card p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">🏆 Рекорд дня</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">{bestDay}</p>
          <p className="mt-0.5 text-[11px] text-zinc-400">максимум за день</p>
        </div>
        <div className="ui-card p-4">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">🎯 Выполнение</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">{doneRate}%</p>
          <p className="mt-0.5 text-[11px] text-zinc-400">
            {doneTasks} из {totalTasks} планов
          </p>
        </div>
      </div>

      {/* Bar chart + Circular percentage donut side by side */}
      <ActivityChart history={history} tasks={tasks} dailyGoal={dailyGoal} />

      {/* Two-column breakdown */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Visual Difficulty / Priority Counter */}
        <div className="ui-card flex flex-col justify-between p-5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base">🎚️</span>
                  <h3 className="text-sm font-semibold">Счётчик сложности и приоритета</h3>
                </div>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Сколько задач каждого уровня уже закрыто и сколько осталось
                </p>
              </div>
              <span className="ui-badge border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                Всего: {totalTasks}
              </span>
            </div>

            {/* Stacked visual ratio bar */}
            {totalTasks > 0 && (
              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-zinc-400">
                  <span>Баланс нагрузки</span>
                  <span>
                    🔴 {difficultyStats[0].sharePct}% · 🟡 {difficultyStats[1].sharePct}% · 🟢 {difficultyStats[2].sharePct}%
                  </span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  {difficultyStats.map(
                    (d) =>
                      d.total > 0 && (
                        <div
                          key={d.key}
                          className="h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full"
                          style={{ width: `${(d.total / totalTasks) * 100}%`, background: d.color }}
                          title={`${d.label}: ${d.total} (${d.sharePct}%)`}
                        />
                      ),
                  )}
                </div>
              </div>
            )}

            {/* 3 Visual Level Cards */}
            <div className="mt-4 space-y-2.5">
              {difficultyStats.map((d) => (
                <div
                  key={d.key}
                  className="rounded-xl border border-zinc-200/95 bg-zinc-50/90 p-3 shadow-2xs dark:border-zinc-800/80 dark:bg-zinc-900/50 dark:shadow-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200/80 bg-white shadow-2xs dark:border-zinc-800 dark:bg-zinc-950">
                        <PriorityMeter priority={d.key} size="md" />
                      </span>
                      <div className="leading-tight">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          <span>{d.emoji}</span>
                          <span>{d.label}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{d.shortDesc}</div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-bold tabular-nums" style={{ color: d.total ? d.color : undefined }}>
                        {d.pct}%
                      </div>
                      <div className="text-[10px] tabular-nums text-zinc-400">
                        {d.done}/{d.total} готово
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-200/70 dark:bg-zinc-800">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${d.pct}%`, background: d.color }}
                      />
                    </div>
                    <span className="shrink-0 text-[10px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
                      {d.left > 0 ? `осталось ${d.left}` : d.total > 0 ? '✅ закрыто' : 'пусто'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3.5 dark:border-zinc-800">
            <span className="text-xs text-zinc-400">Начать историю диаграммы заново?</span>
            <button type="button" onClick={onResetHistory} className="ui-btn-outline h-7 px-2.5 text-xs">
              🔄 Сбросить
            </button>
          </div>
        </div>

        {/* Per list breakdown */}
        <div className="ui-card p-5">
          <div className="mb-1 flex items-center gap-2">
            <span className="text-base">📁</span>
            <h3 className="text-sm font-semibold">Прогресс по спискам</h3>
          </div>
          <p className="mb-4 text-xs text-zinc-500 dark:text-zinc-400">
            Процент выполнения по каждой вашей категории
          </p>
          {listStats.length === 0 ? (
            <p className="py-10 text-center text-xs text-zinc-400">Пока нет задач в списках</p>
          ) : (
            <div className="space-y-3.5">
              {listStats.map((g) => (
                <div
                  key={g.id}
                  className="rounded-xl border border-zinc-200/95 bg-zinc-50/90 p-3 shadow-2xs dark:border-zinc-800/70 dark:bg-zinc-900/40 dark:shadow-none"
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-semibold text-zinc-800 dark:text-zinc-200">
                      <span className="text-sm">{g.emoji}</span>
                      <span>{g.name}</span>
                    </span>
                    <span className="font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
                      {g.pct}% <span className="font-normal text-zinc-400">({g.done}/{g.total})</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200/70 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${g.pct}%`, background: g.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
