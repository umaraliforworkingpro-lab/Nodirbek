import { useEffect, useMemo, useState, type CSSProperties, type MouseEvent } from 'react';
import { Sidebar } from './components/Sidebar';
import { QuickAddBar } from './components/QuickAddBar';
import { TaskRow } from './components/TaskRow';
import { TaskSheet } from './components/TaskSheet';
import { BentoStats } from './components/BentoStats';
import { FocusPill } from './components/FocusPill';
import { BoardView } from './components/BoardView';
import { CommandMenu } from './components/CommandMenu';
import { ActivityChart, StatsView } from './components/ActivityChart';
import { PlansCalendar } from './components/PlansCalendar';
import { SettingsModal } from './components/SettingsModal';
import { usePlanner } from './usePlanner';
import type { FilterMode, LayoutMode, Priority, SortMode, Task, TaskStatus, ToastItem, ViewId } from './types';
import { ACCENTS, cn, formatDueDate, formatTodayHeader, getGreeting, plural, todayISO, uid } from './utils';

const PRIO_WEIGHT: Record<Priority, number> = { high: 3, medium: 2, normal: 1 };
const CONFETTI_EMOJIS = ['🎉', '✨', '⭐', '🔥', '✅'];

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface Particle {
  id: string;
  x: number;
  y: number;
  tx: string;
  ty: string;
  rot: string;
  emoji: string;
}

export default function App() {
  const {
    lists,
    tasks,
    history,
    prefs,
    addTask,
    toggleTask,
    setTaskStatus,
    updateTask,
    rolloverTodayToTomorrow,
    moveOverdueToToday,
    reorderTask,
    deleteTask,
    restoreTask,
    clearCompleted,
    restoreMany,
    addList,
    deleteList,
    updatePrefs,
    resetHistory,
    exportBackup,
    importBackup,
  } = usePlanner();

  const [view, setView] = useState<ViewId>('today');
  const [layout, setLayout] = useState<LayoutMode>('list');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [sort, setSort] = useState<SortMode>('manual');
  const [search, setSearch] = useState('');
  const [calendarDate, setCalendarDate] = useState<string | null>(null);
  const [showDoneSection, setShowDoneSection] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true,
  );

  // Sync light/dark theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('plan-theme', dark ? 'dark' : 'light');
    } catch {
      /* ignore */
    }
  }, [dark]);

  // Sync user's chosen accent color to CSS variables & browser theme-color
  useEffect(() => {
    const a = ACCENTS[prefs.accent] ?? ACCENTS.indigo;
    const root = document.documentElement;
    root.style.setProperty('--accent', a.main);
    root.style.setProperty('--accent-light', a.light);
    root.style.setProperty('--accent-rgb', a.glow);
    root.style.setProperty('--accent-grad', a.gradient);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', a.main);
  }, [prefs.accent]);

  // Listen for PWA install prompt
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Global Ctrl/Cmd + K for Command Palette
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function pushToast(text: string, undo?: () => void) {
    const id = uid();
    setToasts((prev) => [...prev.slice(-2), { id, text, undo }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, undo ? 5000 : 3200);
  }

  function spawnConfetti(x: number, y: number) {
    const batch: Particle[] = Array.from({ length: 6 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.6;
      const dist = 34 + Math.random() * 34;
      return {
        id: uid(),
        x,
        y,
        tx: `${Math.round(Math.cos(angle) * dist)}px`,
        ty: `${Math.round(Math.sin(angle) * dist - 18)}px`,
        rot: `${Math.round((Math.random() - 0.5) * 70)}deg`,
        emoji: CONFETTI_EMOJIS[i % CONFETTI_EMOJIS.length],
      };
    });
    setParticles((prev) => [...prev, ...batch]);
    setTimeout(() => {
      const ids = new Set(batch.map((p) => p.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 900);
  }

  function handleToggleTask(id: string, e: MouseEvent) {
    const { becameDone, nextDue } = toggleTask(id);
    if (becameDone) {
      spawnConfetti(e.clientX, e.clientY);
      if (nextDue) {
        pushToast(`🔁 Повтор запланирован на ${formatDueDate(nextDue).label.toLowerCase()}`);
      }
    }
  }

  function handleSetStatus(id: string, status: TaskStatus) {
    const { nextDue } = setTaskStatus(id, status);
    if (nextDue) {
      pushToast(`🔁 Повтор запланирован на ${formatDueDate(nextDue).label.toLowerCase()}`);
    }
  }

  function handleToggleSubtask(taskId: string, subId: string) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    updateTask(taskId, {
      subtasks: task.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s)),
    });
  }

  function handleDeleteTask(id: string) {
    const removed = deleteTask(id);
    if (removed) {
      pushToast('🗑️ План удалён', () => restoreTask(removed));
    }
  }

  function handleDeleteList(id: string) {
    if (view === `list:${id}`) setView('inbox');
    deleteList(id);
    pushToast('📁 Список удалён, планы перенесены во «Входящие»');
  }

  async function handleInstallPWA() {
    if (!installEvent) return;
    await installEvent.prompt();
    setInstallEvent(null);
  }

  const today = todayISO();
  const greeting = getGreeting();
  const listMap = useMemo(() => new Map(lists.map((l) => [l.id, l])), [lists]);

  const viewMeta = useMemo(() => {
    if (view === 'today')
      return { emoji: greeting.emoji, title: `${greeting.text}!`, badge: 'Сегодня', subtitle: formatTodayHeader() };
    if (view === 'inbox') return { emoji: '📥', title: 'Входящие', badge: 'Inbox', subtitle: 'Неразобранные планы и идеи' };
    if (view === 'upcoming') return { emoji: '📅', title: 'Планы', badge: 'Расписание', subtitle: 'Календарь и все задачи с датой' };
    if (view === 'important') return { emoji: '⭐', title: 'Важные', badge: 'Приоритет', subtitle: 'Ключевые цели в фокусе' };
    if (view === 'completed') return { emoji: '✅', title: 'Выполненные', badge: 'Архив', subtitle: 'Ваши завершённые планы' };
    if (view === 'stats') return { emoji: '📈', title: 'Статистика', badge: 'Аналитика', subtitle: 'Ваш прогресс, ритм и мотивация' };
    const found = lists.find((l) => `list:${l.id}` === view);
    return found
      ? { emoji: found.emoji, title: found.name, badge: 'Список', subtitle: 'Персональный список задач' }
      : { emoji: '📥', title: 'Входящие', badge: 'Inbox', subtitle: '' };
  }, [view, lists, greeting.emoji, greeting.text]);

  const viewTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (view === 'today') return t.dueDate !== null && t.dueDate <= today;
      if (view === 'inbox') return t.listId === null;
      if (view === 'upcoming') {
        if (calendarDate) return t.dueDate === calendarDate;
        return t.dueDate !== null;
      }
      if (view === 'important') return t.important;
      if (view === 'completed') return t.done;
      if (view.startsWith('list:')) return t.listId === view.slice(5);
      return true;
    });
  }, [tasks, view, today, calendarDate]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = viewTasks.filter((t) => {
      if (view !== 'completed' && layout === 'list') {
        if (filter === 'active' && t.done) return false;
        if (filter === 'done' && !t.done) return false;
      }
      if (q) {
        const hay = `${t.title} ${t.note} ${t.subtasks.map((s) => s.title).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sortFn = (a: Task, b: Task) => {
      if (sort === 'priority') return PRIO_WEIGHT[b.priority] - PRIO_WEIGHT[a.priority] || a.order - b.order;
      if (sort === 'date') {
        if (!a.dueDate && !b.dueDate) return a.order - b.order;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      return a.order - b.order;
    };

    return [...list].sort(sortFn);
  }, [viewTasks, filter, search, sort, view, layout]);

  const activeTasks = filteredTasks.filter((t) => !t.done);
  const doneTasks = filteredTasks.filter((t) => t.done);
  const doneInView = viewTasks.filter((t) => t.done).length;
  const overdueCount = useMemo(
    () => tasks.filter((t) => !t.done && t.dueDate !== null && t.dueDate < today).length,
    [tasks, today],
  );
  const openTodayCount = useMemo(
    () => tasks.filter((t) => !t.done && t.dueDate === today).length,
    [tasks, today],
  );

  const editingTask = editingId ? tasks.find((t) => t.id === editingId) ?? null : null;
  const showListBadges = !view.startsWith('list:');

  function handleClearCompleted() {
    const removed = clearCompleted(viewTasks.map((t) => t.id));
    if (removed.length) {
      pushToast(`🧹 Очищено выполненных: ${removed.length}`, () => restoreMany(removed));
    }
  }

  function handleRolloverTomorrow() {
    const { count, undo } = rolloverTodayToTomorrow();
    if (count > 0) {
      pushToast(`➡️ Перенесено на завтра: ${count} ${plural(count, 'план', 'плана', 'планов')}`, undo);
    }
  }

  function handleMoveOverdueToday() {
    const { count, undo } = moveOverdueToToday();
    if (count > 0) {
      pushToast(`☀️ Перенесено на сегодня: ${count} ${plural(count, 'план', 'плана', 'планов')}`, undo);
    }
  }

  function handleQuickAddStatus(title: string, status: TaskStatus) {
    addTask({
      title,
      status,
      listId: view.startsWith('list:') ? view.slice(5) : null,
      dueDate: view === 'upcoming' && calendarDate ? calendarDate : view === 'today' ? today : null,
      priority: view === 'important' ? 'high' : 'normal',
      important: view === 'important',
    });
  }

  return (
    <div className="bg-modern-grid relative flex h-full overflow-hidden">
      <div className="ambient-glow pointer-events-none fixed inset-0 z-0" />

      <div className="relative z-10 flex h-full w-full overflow-hidden">
        <Sidebar
          view={view}
          onSelect={(v) => {
            setView(v);
            setFilter('all');
            if (v !== 'upcoming') setCalendarDate(null);
          }}
          lists={lists}
          tasks={tasks}
          onAddList={(name, emoji, color) => {
            const created = addList(name, emoji, color);
            setView(`list:${created.id}`);
            pushToast(`${emoji} Список «${name}» создан`);
          }}
          onDeleteList={handleDeleteList}
          onOpenCommand={() => setCmdOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          canInstall={!!installEvent}
          onInstall={() => void handleInstallPWA()}
          dark={dark}
          onToggleTheme={() => setDark((d) => !d)}
          mobileOpen={mobileMenu}
          onCloseMobile={() => setMobileMenu(false)}
        />

        {/* Main workspace */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-zinc-200/95 bg-white/90 px-4 shadow-[0_1px_6px_-2px_rgb(15_23_42/0.06)] backdrop-blur-md dark:border-zinc-800/75 dark:bg-zinc-950/75 dark:shadow-none sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenu(true)}
                className="ui-btn-outline h-8 w-8 p-0 text-base md:hidden"
                aria-label="Открыть меню"
              >
                ☰
              </button>
              <div className="flex min-w-0 items-center gap-1.5 text-sm">
                <span className="hidden text-zinc-400 sm:inline">My Planner</span>
                <span className="hidden text-zinc-300 dark:text-zinc-700 sm:inline">/</span>
                <span className="text-base">{viewMeta.emoji}</span>
                <span className="truncate font-semibold">{view === 'today' ? 'Сегодня' : viewMeta.title}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <FocusPill
                tasks={tasks}
                onCompleteTask={(id) => {
                  const { nextDue } = toggleTask(id);
                  pushToast(
                    nextDue
                      ? `✅ Выполнено! Повтор запланирован на ${formatDueDate(nextDue).label.toLowerCase()}`
                      : '✅ План выполнен во время фокус-сессии!',
                  );
                }}
                onNotify={(msg) => pushToast(msg)}
              />

              {view !== 'completed' && view !== 'stats' && (
                <div className="hidden items-center rounded-lg border border-zinc-300/75 bg-zinc-100 p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900 sm:inline-flex">
                  <button
                    type="button"
                    onClick={() => setLayout('list')}
                    className={cn(
                      'rounded-md px-2.5 py-1 font-medium transition cursor-pointer',
                      layout === 'list'
                        ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200',
                    )}
                  >
                    📋 Список
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayout('board')}
                    className={cn(
                      'rounded-md px-2.5 py-1 font-medium transition cursor-pointer',
                      layout === 'board'
                        ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200',
                    )}
                  >
                    🧩 Доска
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="ui-btn-outline h-8 w-8 p-0 text-sm md:hidden"
                aria-label="Поиск"
              >
                🔍
              </button>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
            <div className={cn('mx-auto space-y-6 transition-all', layout === 'board' || view === 'stats' ? 'max-w-5xl' : 'max-w-4xl')}>
              {/* Hero title */}
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="text-3xl leading-none">{viewMeta.emoji}</span>
                    <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{viewMeta.title}</h1>
                  </div>
                  {viewMeta.subtitle && (
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">{viewMeta.subtitle}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {view !== 'completed' && view !== 'stats' && (
                    <div className="inline-flex items-center rounded-lg border border-zinc-300/75 bg-zinc-100 p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900 sm:hidden">
                      <button
                        type="button"
                        onClick={() => setLayout('list')}
                        className={cn(
                          'rounded-md px-2 py-1 font-medium cursor-pointer',
                          layout === 'list' ? 'bg-white shadow-2xs dark:bg-zinc-800' : 'text-zinc-500',
                        )}
                      >
                        📋
                      </button>
                      <button
                        type="button"
                        onClick={() => setLayout('board')}
                        className={cn(
                          'rounded-md px-2 py-1 font-medium cursor-pointer',
                          layout === 'board' ? 'bg-white shadow-2xs dark:bg-zinc-800' : 'text-zinc-500',
                        )}
                      >
                        🧩
                      </button>
                    </div>
                  )}

                  {view === 'today' && openTodayCount > 0 && (
                    <button
                      type="button"
                      onClick={handleRolloverTomorrow}
                      className="ui-btn-outline h-8 px-2.5 text-xs"
                      title="Перенести все невыполненные планы на завтра"
                    >
                      ➡️ На завтра ({openTodayCount})
                    </button>
                  )}

                  {view !== 'stats' && doneInView > 0 && (
                    <button type="button" onClick={handleClearCompleted} className="ui-btn-outline h-8 px-2.5 text-xs">
                      🧹 Очистить готовые ({doneInView})
                    </button>
                  )}
                </div>
              </div>

              {view === 'stats' ? (
                <StatsView
                  tasks={tasks}
                  lists={lists}
                  history={history}
                  dailyGoal={prefs.dailyGoal}
                  onResetHistory={() => {
                    resetHistory();
                    pushToast('🔄 История статистики сброшена');
                  }}
                />
              ) : (
                <>
                  {/* Overdue banner on Today */}
                  {view === 'today' && overdueCount > 0 && (
                    <div className="animate-fade-up flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-200/90 bg-red-50/90 px-4 py-2.5 text-xs text-red-800 shadow-2xs dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-200">
                      <span className="font-medium">
                        ⚠️ Просрочено: {overdueCount} {plural(overdueCount, 'план', 'плана', 'планов')} с прошлых дней
                      </span>
                      <button
                        type="button"
                        onClick={handleMoveOverdueToday}
                        className="ui-btn-outline h-7 border-red-200 px-2.5 text-xs text-red-700 hover:bg-red-100 dark:border-red-800 dark:text-red-200 dark:hover:bg-red-900/50"
                      >
                        ☀️ Перенести на сегодня
                      </button>
                    </div>
                  )}

                  {/* Bento KPI strip */}
                  {view !== 'completed' && (
                    <BentoStats
                      tasks={tasks}
                      viewTasks={viewTasks}
                      isTodayView={view === 'today'}
                      onSelectView={(v) => setView(v)}
                    />
                  )}

                  {/* Monthly Mini-Calendar on Plans view */}
                  {view === 'upcoming' && (
                    <PlansCalendar tasks={tasks} selectedDate={calendarDate} onSelectDate={setCalendarDate} />
                  )}

                  {/* Compact live motivation bar chart + circular % donut on Today */}
                  {view === 'today' && (
                    <ActivityChart
                      history={history}
                      tasks={tasks}
                      dailyGoal={prefs.dailyGoal}
                      compact
                      onOpenStats={() => setView('stats')}
                    />
                  )}

                  {/* Quick add */}
                  {view !== 'completed' && (
                    <QuickAddBar
                      view={view}
                      lists={lists}
                      defaultDate={view === 'upcoming' ? calendarDate : null}
                      onAdd={addTask}
                    />
                  )}

                  {/* Search, Filter Tabs & Sort */}
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm opacity-70">
                        🔍
                      </span>
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Фильтр по названию или заметке…"
                        className="ui-input h-9 pl-9 pr-8"
                      />
                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs opacity-60 hover:opacity-100 cursor-pointer"
                        >
                          ✖️
                        </button>
                      )}
                    </div>

                    {view !== 'completed' && layout === 'list' && (
                      <div className="inline-flex h-9 items-center rounded-lg border border-zinc-300/75 bg-zinc-200/60 p-0.5 text-xs dark:border-zinc-800/80 dark:bg-zinc-900">
                        {(
                          [
                            ['all', 'Все'],
                            ['active', 'Активные'],
                            ['done', 'Готовые'],
                          ] as [FilterMode, string][]
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setFilter(id)}
                            className={cn(
                              'flex-1 rounded-md px-2.5 py-1 font-medium transition-all cursor-pointer sm:flex-none',
                              filter === id
                                ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                                : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200',
                            )}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}

                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value as SortMode)}
                      className="ui-input h-9 w-full text-xs sm:w-auto cursor-pointer"
                      aria-label="Сортировка"
                    >
                      <option value="manual">↕️ Свой порядок</option>
                      <option value="priority">🔥 По приоритету</option>
                      <option value="date">📅 По дате</option>
                    </select>
                  </div>

                  {/* Main List or Kanban Board */}
                  {layout === 'board' && view !== 'completed' ? (
                    <BoardView
                      tasks={filteredTasks}
                      listMap={listMap}
                      onToggle={handleToggleTask}
                      onSetStatus={handleSetStatus}
                      onEdit={(t) => setEditingId(t.id)}
                      onDelete={handleDeleteTask}
                      onQuickAddStatus={handleQuickAddStatus}
                    />
                  ) : filteredTasks.length === 0 ? (
                    <div className="ui-card flex flex-col items-center justify-center border-dashed py-16 text-center">
                      <span className="mb-2.5 text-4xl">{search ? '🔍' : view === 'completed' ? '🏆' : '✨'}</span>
                      <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                        {search
                          ? 'Ничего не найдено'
                          : view === 'completed'
                            ? 'Пока нет выполненных планов'
                            : calendarDate
                              ? 'На выбранную дату планов нет'
                              : 'Здесь пока чисто'}
                      </p>
                      <p className="mt-1 max-w-xs text-xs text-zinc-500 dark:text-zinc-400">
                        {search
                          ? 'Попробуйте изменить поисковый запрос или фильтр'
                          : view === 'completed'
                            ? 'Отметьте любой план галочкой — он красиво вычеркнется и попадёт сюда'
                            : 'Добавьте план выше и нажмите Enter или откройте быстрое меню Ctrl+K'}
                      </p>
                    </div>
                  ) : view === 'completed' || filter === 'done' ? (
                    <div className="space-y-2">
                      {doneTasks.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          list={task.listId ? listMap.get(task.listId) : undefined}
                          showListBadge={showListBadges}
                          onToggle={handleToggleTask}
                          onToggleSubtask={handleToggleSubtask}
                          onSetStatus={handleSetStatus}
                          onToggleImportant={(id) => updateTask(id, { important: !task.important })}
                          onEdit={(t) => setEditingId(t.id)}
                          onDelete={handleDeleteTask}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {activeTasks.length > 0 && (
                        <div className="space-y-2">
                          {activeTasks.map((task) => (
                            <TaskRow
                              key={task.id}
                              task={task}
                              list={task.listId ? listMap.get(task.listId) : undefined}
                              showListBadge={showListBadges}
                              draggable={sort === 'manual'}
                              onToggle={handleToggleTask}
                              onToggleSubtask={handleToggleSubtask}
                              onSetStatus={handleSetStatus}
                              onToggleImportant={(id) => updateTask(id, { important: !task.important })}
                              onEdit={(t) => setEditingId(t.id)}
                              onDelete={handleDeleteTask}
                              onDragStart={setDragId}
                              onDropOn={(targetId) => {
                                if (dragId) reorderTask(dragId, targetId);
                                setDragId(null);
                              }}
                            />
                          ))}
                        </div>
                      )}

                      {filter === 'all' && doneTasks.length > 0 && (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => setShowDoneSection((v) => !v)}
                            className="flex items-center gap-1.5 px-1 text-xs font-semibold text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 cursor-pointer"
                          >
                            <span>{showDoneSection ? '🔽' : '▶️'}</span>
                            <span>Выполненные ({doneTasks.length})</span>
                          </button>

                          {showDoneSection && (
                            <div className="space-y-2">
                              {doneTasks.map((task) => (
                                <TaskRow
                                  key={task.id}
                                  task={task}
                                  list={task.listId ? listMap.get(task.listId) : undefined}
                                  showListBadge={showListBadges}
                                  onToggle={handleToggleTask}
                                  onToggleSubtask={handleToggleSubtask}
                                  onSetStatus={handleSetStatus}
                                  onToggleImportant={(id) => updateTask(id, { important: !task.important })}
                                  onEdit={(t) => setEditingId(t.id)}
                                  onDelete={handleDeleteTask}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Right slide-over editor sheet */}
      <TaskSheet
        task={editingTask}
        lists={lists}
        onClose={() => setEditingId(null)}
        onUpdate={updateTask}
        onDelete={handleDeleteTask}
      />

      {/* Command Palette (Ctrl/Cmd + K) */}
      <CommandMenu
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        tasks={tasks}
        lists={lists}
        dark={dark}
        layout={layout}
        onSelectView={(v) => setView(v)}
        onOpenTask={(t) => setEditingId(t.id)}
        onQuickCreate={(title) => {
          addTask({
            title,
            listId: view.startsWith('list:') ? view.slice(5) : null,
            dueDate: view === 'today' ? today : null,
            priority: 'normal',
          });
          pushToast(`✨ План «${title}» добавлен`);
        }}
        onToggleTheme={() => setDark((d) => !d)}
        onToggleLayout={() => setLayout((l) => (l === 'list' ? 'board' : 'list'))}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Settings, Daily Goal, Accent & JSON Backup */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        onUpdatePrefs={updatePrefs}
        onExport={exportBackup}
        onImport={importBackup}
        onNotify={(msg) => pushToast(msg)}
        canInstall={!!installEvent}
        onInstall={() => void handleInstallPWA()}
      />

      {/* Celebratory emoji confetti */}
      <div className="pointer-events-none fixed inset-0 z-[65] overflow-hidden">
        {particles.map((p) => (
          <span
            key={p.id}
            className="animate-confetti absolute text-sm select-none"
            style={
              {
                left: p.x,
                top: p.y,
                '--tx': p.tx,
                '--ty': p.ty,
                '--rot': p.rot,
              } as CSSProperties
            }
          >
            {p.emoji}
          </span>
        ))}
      </div>

      {/* Sonner-style Toasts */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="animate-fade-up pointer-events-auto flex items-center gap-3 rounded-xl border border-zinc-200 bg-white/95 px-4 py-2.5 text-sm shadow-xl backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/95"
            >
              <span>{t.text}</span>
              {t.undo && (
                <button
                  type="button"
                  onClick={() => {
                    t.undo?.();
                    setToasts((prev) => prev.filter((x) => x.id !== t.id));
                  }}
                  className="ui-btn-outline h-7 px-2 text-xs"
                >
                  ↩️ Отменить
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
