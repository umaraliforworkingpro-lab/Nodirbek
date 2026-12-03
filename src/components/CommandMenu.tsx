import { useEffect, useMemo, useState } from 'react';
import type { CustomList, LayoutMode, Task, ViewId } from '../types';
import { cn, formatDueDate } from '../utils';

interface CommandMenuProps {
  open: boolean;
  onClose: () => void;
  tasks: Task[];
  lists: CustomList[];
  dark: boolean;
  layout: LayoutMode;
  onSelectView: (v: ViewId) => void;
  onOpenTask: (task: Task) => void;
  onQuickCreate: (title: string) => void;
  onToggleTheme: () => void;
  onToggleLayout: () => void;
  onOpenSettings: () => void;
}

export function CommandMenu({
  open,
  onClose,
  tasks,
  lists,
  dark,
  layout,
  onSelectView,
  onOpenTask,
  onQuickCreate,
  onToggleTheme,
  onToggleLayout,
  onOpenSettings,
}: CommandMenuProps) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);

  const matchedTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks
      .filter((t) => !q || t.title.toLowerCase().includes(q) || t.note.toLowerCase().includes(q))
      .slice(0, 6);
  }, [tasks, query]);

  if (!open) return null;

  const trimmed = query.trim();

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[14vh] backdrop-blur-xs"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="animate-fade-up w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex items-center gap-2.5 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <span className="text-base">🔍</span>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && trimmed && matchedTasks.length === 0) {
                onQuickCreate(trimmed);
                onClose();
              }
            }}
            placeholder="Поиск планов, списков или быстрых команд…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-400"
          />
          <kbd>ESC</kbd>
        </div>

        <div className="max-h-96 space-y-3 overflow-y-auto p-2.5">
          {trimmed && (
            <div>
              <p className="px-2 pb-1 text-[11px] font-medium text-zinc-400">Быстрое действие</p>
              <button
                type="button"
                onClick={() => {
                  onQuickCreate(trimmed);
                  onClose();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-zinc-100 dark:hover:bg-zinc-800/80 cursor-pointer"
              >
                <span>➕</span>
                <span className="truncate">
                  Создать план <strong className="font-semibold">«{trimmed}»</strong>
                </span>
              </button>
            </div>
          )}

          {matchedTasks.length > 0 && (
            <div>
              <p className="px-2 pb-1 text-[11px] font-medium text-zinc-400">Планы</p>
              <div className="space-y-0.5">
                {matchedTasks.map((task) => {
                  const due = task.dueDate ? formatDueDate(task.dueDate) : null;
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => {
                        onOpenTask(task);
                        onClose();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-zinc-100 dark:hover:bg-zinc-800/80 cursor-pointer"
                    >
                      <span>{task.done ? '✅' : task.emoji || '📝'}</span>
                      <span className={cn('flex-1 truncate', task.done && 'text-zinc-400 line-through')}>
                        {task.title}
                      </span>
                      {due && <span className="text-xs text-zinc-400">{due.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <p className="px-2 pb-1 text-[11px] font-medium text-zinc-400">Перейти к разделу</p>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  ['today', '☀️', 'Сегодня'],
                  ['inbox', '📥', 'Входящие'],
                  ['upcoming', '📅', 'Планы'],
                  ['important', '⭐', 'Важные'],
                  ['stats', '📈', 'Статистика'],
                  ...lists.map((l): [ViewId, string, string] => [`list:${l.id}`, l.emoji, l.name]),
                ] as [ViewId, string, string][]
              ).map(([id, em, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSelectView(id);
                    onClose();
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/80 cursor-pointer"
                >
                  <span>{em}</span>
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-zinc-100 pt-2 dark:border-zinc-800">
            <p className="px-2 pb-1 text-[11px] font-medium text-zinc-400">Интерфейс</p>
            <div className="flex flex-wrap gap-1.5 px-1">
              <button
                type="button"
                onClick={() => {
                  onToggleTheme();
                  onClose();
                }}
                className="ui-btn-outline h-8 px-2.5 text-xs"
              >
                {dark ? '☀️ Светлая тема' : '🌙 Тёмная тема'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleLayout();
                  onClose();
                }}
                className="ui-btn-outline h-8 px-2.5 text-xs"
              >
                {layout === 'list' ? '🧩 Переключить на Доску' : '📋 Переключить на Список'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
                className="ui-btn-outline h-8 px-2.5 text-xs"
              >
                ⚙️ Настройки и бэкап
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
