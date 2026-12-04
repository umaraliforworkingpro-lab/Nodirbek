import { useState, type FormEvent } from 'react';
import type { CustomList, SmartView, Task, ViewId } from '../types';
import { cn, LIST_COLORS, LIST_EMOJIS, todayISO } from '../utils';

interface SidebarProps {
  view: ViewId;
  onSelect: (v: ViewId) => void;
  lists: CustomList[];
  tasks: Task[];
  onAddList: (name: string, emoji: string, color: string) => void;
  onDeleteList: (id: string) => void;
  onOpenCommand: () => void;
  onOpenSettings: () => void;
  canInstall: boolean;
  onInstall: () => void;
  dark: boolean;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SMART_ITEMS: { id: SmartView; emoji: string; label: string }[] = [
  { id: 'today', emoji: '☀️', label: 'Сегодня' },
  { id: 'inbox', emoji: '📥', label: 'Входящие' },
  { id: 'upcoming', emoji: '📅', label: 'Планы' },
  { id: 'important', emoji: '⭐', label: 'Важные' },
  { id: 'completed', emoji: '✅', label: 'Выполненные' },
  { id: 'stats', emoji: '📈', label: 'Статистика' },
];

export function Sidebar({
  view,
  onSelect,
  lists,
  tasks,
  onAddList,
  onDeleteList,
  onOpenCommand,
  onOpenSettings,
  canInstall,
  onInstall,
  dark,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('🎯');
  const [color, setColor] = useState(LIST_COLORS[0]);

  const today = todayISO();

  const counts: Record<SmartView, number> = {
    today: tasks.filter((t) => !t.done && t.dueDate && t.dueDate <= today).length,
    inbox: tasks.filter((t) => !t.done && t.listId === null).length,
    upcoming: tasks.filter((t) => !t.done && t.dueDate !== null).length,
    important: tasks.filter((t) => !t.done && t.important).length,
    completed: tasks.filter((t) => t.done).length,
    stats: 0,
  };

  const todayAll = tasks.filter((t) => t.dueDate && t.dueDate <= today);
  const todayDone = todayAll.filter((t) => t.done).length;
  const todayPct = todayAll.length ? Math.round((todayDone / todayAll.length) * 100) : 0;

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onAddList(name.trim(), emoji, color);
    setName('');
    setEmoji('🎯');
    setColor(LIST_COLORS[0]);
    setCreating(false);
  }

  const content = (
    <aside className="flex h-full w-66 shrink-0 flex-col border-r border-zinc-200/95 bg-white shadow-[1px_0_12px_-4px_rgb(15_23_42/0.07)] dark:border-zinc-800/80 dark:bg-zinc-950/90 dark:shadow-none dark:backdrop-blur-xl">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between border-b border-zinc-200/90 px-4 dark:border-zinc-800/70">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-xl text-sm shadow-sm"
            style={{ background: 'var(--accent-grad)' }}
          >
            ✅
          </span>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight">My Planner</div>
            <div className="text-[10px] font-medium text-zinc-400">Личный планировщик</div>
          </div>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onCloseMobile();
            }}
            className="ui-btn-ghost h-8 w-8 p-0 text-sm"
            title="Настройки, цель, цвет и резервная копия"
            aria-label="Настройки"
          >
            ⚙️
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="ui-btn-ghost h-8 w-8 p-0 text-base"
            title={dark ? 'Светлая тема' : 'Тёмная тема'}
            aria-label="Переключить тему"
          >
            {dark ? '☀️' : '🌙'}
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="ui-btn-ghost h-8 w-8 p-0 text-sm md:hidden"
            aria-label="Закрыть меню"
          >
            ✖️
          </button>
        </div>
      </div>

      {/* Command Palette Trigger */}
      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={() => {
            onOpenCommand();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-2 rounded-lg border border-zinc-300/80 bg-zinc-50 px-2.5 py-2 text-xs text-zinc-600 shadow-2xs transition hover:border-zinc-400/80 hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:shadow-none dark:hover:border-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
        >
          <span>🔍</span>
          <span className="flex-1 text-left">Быстрый поиск…</span>
          <kbd>Ctrl K</kbd>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <div className="space-y-0.5">
          {SMART_ITEMS.map((item) => {
            const active = view === item.id;
            const count = counts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-all cursor-pointer',
                  active
                    ? 'bg-zinc-900 text-zinc-50 shadow-sm dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50',
                )}
              >
                <span className="text-base leading-none">{item.emoji}</span>
                <span className="flex-1 truncate text-left">{item.label}</span>
                {count > 0 && (
                  <span
                    className={cn(
                      'rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
                      active
                        ? 'bg-white/20 text-white dark:bg-black/15 dark:text-zinc-900'
                        : 'bg-zinc-200/70 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Custom lists */}
        <div>
          <div className="mb-1.5 flex items-center justify-between px-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              Списки
            </span>
            <button
              type="button"
              onClick={() => setCreating((v) => !v)}
              className="ui-btn-ghost h-6 px-1.5 py-0 text-xs text-zinc-500"
              title="Новый список"
            >
              ➕
            </button>
          </div>

          {creating && (
            <form
              onSubmit={handleCreate}
              className="animate-fade-up mb-2.5 space-y-2.5 rounded-xl border border-zinc-200 bg-white p-2.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-center gap-1.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-base dark:border-zinc-700 dark:bg-zinc-800">
                  {emoji}
                </span>
                <input
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Название списка…"
                  maxLength={32}
                  className="ui-input h-8 text-xs"
                />
              </div>
              <div className="grid grid-cols-8 gap-1">
                {LIST_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={cn(
                      'flex h-6 w-6 items-center justify-center rounded text-sm transition hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer',
                      emoji === em && 'bg-zinc-200 ring-1 ring-zinc-400 dark:bg-zinc-700',
                    )}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 px-0.5">
                {LIST_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={cn(
                      'h-4 w-4 rounded-full transition cursor-pointer',
                      color === c && 'ring-2 ring-zinc-900 ring-offset-1 dark:ring-zinc-100 dark:ring-offset-zinc-900',
                    )}
                    style={{ background: c }}
                    aria-label={c}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-1.5">
                <button type="button" onClick={() => setCreating(false)} className="ui-btn-ghost h-7 px-2 text-xs">
                  Отмена
                </button>
                <button type="submit" className="ui-btn-primary h-7 px-2.5 py-0 text-xs">
                  Создать
                </button>
              </div>
            </form>
          )}

          <div className="space-y-0.5">
            {lists.map((list) => {
              const id: ViewId = `list:${list.id}`;
              const active = view === id;
              const count = tasks.filter((t) => !t.done && t.listId === list.id).length;
              return (
                <div key={list.id} className="group relative flex items-center">
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(id);
                      onCloseMobile();
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 pr-8 text-sm font-medium transition-all cursor-pointer',
                      active
                        ? 'bg-zinc-900 text-zinc-50 shadow-sm dark:bg-zinc-100 dark:text-zinc-950'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-50',
                    )}
                  >
                    <span className="text-base leading-none">{list.emoji}</span>
                    <span className="flex-1 truncate text-left">{list.name}</span>
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full group-hover:opacity-0 transition-opacity"
                      style={{ background: list.color }}
                    />
                    {count > 0 && (
                      <span
                        className={cn(
                          'rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums group-hover:opacity-0 transition-opacity',
                          active
                            ? 'bg-white/20 text-white dark:bg-black/15 dark:text-zinc-900'
                            : 'bg-zinc-200/70 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteList(list.id);
                    }}
                    title="Удалить список"
                    className={cn(
                      'absolute right-1.5 flex h-6 w-6 items-center justify-center rounded-md text-xs opacity-0 transition group-hover:opacity-100 cursor-pointer',
                      active ? 'hover:bg-white/20 dark:hover:bg-black/15' : 'hover:bg-zinc-200 dark:hover:bg-zinc-700',
                    )}
                  >
                    🗑️
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Footer today progress */}
      <div className="space-y-2 border-t border-zinc-200/90 p-3 dark:border-zinc-800/70">
        {canInstall && (
          <button type="button" onClick={onInstall} className="ui-btn-outline h-8 w-full text-xs">
            📲 Установить приложение
          </button>
        )}
        <div className="rounded-xl border border-zinc-200/95 bg-zinc-50/90 p-3 shadow-2xs dark:border-zinc-800 dark:bg-gradient-to-br dark:from-zinc-900 dark:to-zinc-950">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              {todayPct === 100 && todayAll.length > 0 ? '🎉 День закрыт!' : '🔥 Прогресс дня'}
            </span>
            <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {todayPct}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200/70 dark:bg-zinc-800">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${todayPct}%`,
                background: todayPct === 100 && todayAll.length > 0 ? '#10b981' : 'var(--accent-grad)',
              }}
            />
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden h-full md:block">{content}</div>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-black/50 backdrop-blur-xs md:hidden"
          onMouseDown={(e) => e.target === e.currentTarget && onCloseMobile()}
        >
          {content}
        </div>
      )}
    </>
  );
}
