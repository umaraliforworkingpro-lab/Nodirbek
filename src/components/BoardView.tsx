import { useState } from 'react';
import type { CustomList, Task, TaskStatus } from '../types';
import { cn, formatDueDate, RECURRENCE_META } from '../utils';

interface BoardViewProps {
  tasks: Task[];
  listMap: Map<string, CustomList>;
  onToggle: (id: string, e: React.MouseEvent) => void;
  onSetStatus: (id: string, status: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onQuickAddStatus: (title: string, status: TaskStatus) => void;
}

const COLUMNS: { id: TaskStatus; emoji: string; label: string; accent: string }[] = [
  { id: 'todo', emoji: '📝', label: 'К выполнению', accent: 'bg-zinc-400' },
  { id: 'in_progress', emoji: '⚡', label: 'В процессе', accent: 'bg-indigo-500' },
  { id: 'done', emoji: '✅', label: 'Выполнено', accent: 'bg-emerald-500' },
];

export function BoardView({
  tasks,
  listMap,
  onToggle,
  onSetStatus,
  onEdit,
  onDelete,
  onQuickAddStatus,
}: BoardViewProps) {
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<TaskStatus | null>(null);
  const [addingCol, setAddingCol] = useState<TaskStatus | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  return (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.id);
        const isOver = overCol === col.id;

        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              setOverCol(col.id);
            }}
            onDragLeave={() => setOverCol((prev) => (prev === col.id ? null : prev))}
            onDrop={(e) => {
              e.preventDefault();
              setOverCol(null);
              const id = e.dataTransfer.getData('text/plain') || dragTaskId;
              if (id) onSetStatus(id, col.id);
              setDragTaskId(null);
            }}
            className={cn(
              'flex min-h-[320px] flex-col rounded-xl border border-zinc-300/75 bg-white/75 p-3 shadow-[0_1px_3px_rgb(15_23_42/0.04)] transition-colors dark:border-zinc-800/80 dark:bg-zinc-900/35 dark:shadow-none',
              isOver && 'border-indigo-500/60 bg-indigo-500/[0.04] ring-1 ring-indigo-500/30',
            )}
          >
            {/* Column header */}
            <div className="mb-3 flex items-center justify-between px-0.5">
              <div className="flex items-center gap-2">
                <span className={cn('h-2 w-2 rounded-full', col.accent)} />
                <span className="text-sm">{col.emoji}</span>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-700 dark:text-zinc-300">
                  {col.label}
                </h3>
                <span className="rounded-md bg-zinc-200/70 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                  {colTasks.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddingCol(addingCol === col.id ? null : col.id);
                  setDraftTitle('');
                }}
                className="ui-btn-ghost h-6 w-6 p-0 text-xs"
                title="Добавить в колонку"
              >
                ➕
              </button>
            </div>

            {addingCol === col.id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draftTitle.trim()) return;
                  onQuickAddStatus(draftTitle.trim(), col.id);
                  setDraftTitle('');
                  setAddingCol(null);
                }}
                className="animate-fade-up mb-2.5 space-y-1.5 rounded-lg border border-zinc-200 bg-white p-2 shadow-xs dark:border-zinc-800 dark:bg-zinc-900"
              >
                <input
                  autoFocus
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Escape' && setAddingCol(null)}
                  placeholder="Название плана…"
                  className="ui-input h-8 text-xs"
                />
                <div className="flex justify-end gap-1">
                  <button type="button" onClick={() => setAddingCol(null)} className="ui-btn-ghost h-7 px-2 text-xs">
                    Отмена
                  </button>
                  <button type="submit" className="ui-btn-primary h-7 px-2.5 py-0 text-xs">
                    Добавить
                  </button>
                </div>
              </form>
            )}

            {/* Cards */}
            <div className="flex flex-1 flex-col gap-2">
              {colTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-zinc-200/80 p-6 text-center text-xs text-zinc-400 dark:border-zinc-800">
                  Перетащите план сюда
                </div>
              ) : (
                colTasks.map((task) => {
                  const due = task.dueDate ? formatDueDate(task.dueDate) : null;
                  const list = task.listId ? listMap.get(task.listId) : undefined;
                  const subDone = task.subtasks.filter((s) => s.done).length;

                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        setDragTaskId(task.id);
                        e.dataTransfer.setData('text/plain', task.id);
                      }}
                      onDragEnd={() => {
                        setDragTaskId(null);
                        setOverCol(null);
                      }}
                      className={cn(
                        'ui-card group cursor-grab p-3 transition-all hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md active:cursor-grabbing dark:hover:border-zinc-700',
                        task.done && 'opacity-70',
                        dragTaskId === task.id && 'opacity-40',
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={(e) => onToggle(task.id, e)}
                          className={cn(
                            'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border text-[11px] font-bold transition-all cursor-pointer',
                            task.done
                              ? 'animate-check border-emerald-500 bg-emerald-500 text-white'
                              : 'border-zinc-300 hover:border-indigo-500 dark:border-zinc-600',
                          )}
                        >
                          {task.done && '✓'}
                        </button>
                        <div className="min-w-0 flex-1 cursor-pointer" onClick={() => onEdit(task)}>
                          <p
                            className={cn(
                              'break-words text-sm leading-snug',
                              task.done
                                ? 'text-zinc-400 line-through dark:text-zinc-500'
                                : 'font-medium text-zinc-900 dark:text-zinc-100',
                            )}
                          >
                            {task.emoji && <span className="mr-1">{task.emoji}</span>}
                            {task.title}
                          </p>
                          {task.note && (
                            <p className="mt-1 line-clamp-2 text-[11px] text-zinc-500 dark:text-zinc-400">{task.note}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onDelete(task.id)}
                          className="text-xs opacity-0 transition group-hover:opacity-70 hover:!opacity-100 cursor-pointer"
                          title="Удалить"
                        >
                          🗑️
                        </button>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1">
                        {task.priority === 'high' && (
                          <span className="ui-badge border-red-200/80 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                            🔴
                          </span>
                        )}
                        {task.priority === 'medium' && (
                          <span className="ui-badge border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                            🟡
                          </span>
                        )}
                        {due && (
                          <span
                            className={cn(
                              'ui-badge',
                              due.overdue && !task.done
                                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
                                : 'border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400',
                            )}
                          >
                            📅 {due.label}
                            {task.dueTime ? ` · ${task.dueTime}` : ''}
                          </span>
                        )}
                        {task.recurrence !== 'none' && (
                          <span
                            className="ui-badge border-[var(--accent)]/35 bg-[var(--accent)]/10 text-[var(--accent)]"
                            title={RECURRENCE_META[task.recurrence].label}
                          >
                            🔁 {RECURRENCE_META[task.recurrence].short}
                          </span>
                        )}
                        {task.subtasks.length > 0 && (
                          <span className="ui-badge border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                            ☑️ {subDone}/{task.subtasks.length}
                          </span>
                        )}
                        {list && (
                          <span className="ui-badge border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                            {list.emoji} {list.name}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
