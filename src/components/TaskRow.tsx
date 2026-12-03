import { useState, type DragEvent, type MouseEvent } from 'react';
import type { CustomList, Task, TaskStatus } from '../types';
import { cn, formatDueDate, RECURRENCE_META } from '../utils';
import { PriorityMeter } from './PriorityMeter';

interface TaskRowProps {
  task: Task;
  list?: CustomList;
  showListBadge?: boolean;
  draggable?: boolean;
  onToggle: (id: string, e: MouseEvent) => void;
  onToggleSubtask: (taskId: string, subId: string) => void;
  onSetStatus: (id: string, status: TaskStatus) => void;
  onToggleImportant: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onDragStart?: (id: string) => void;
  onDropOn?: (targetId: string) => void;
}

export function TaskRow({
  task,
  list,
  showListBadge,
  draggable,
  onToggle,
  onToggleSubtask,
  onSetStatus,
  onToggleImportant,
  onEdit,
  onDelete,
  onDragStart,
  onDropOn,
}: TaskRowProps) {
  const [expanded, setExpanded] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const due = task.dueDate ? formatDueDate(task.dueDate) : null;
  const subDone = task.subtasks.filter((s) => s.done).length;

  const accentBorder =
    task.done
      ? 'border-l-emerald-500/50 dark:border-l-emerald-500/40'
      : task.priority === 'high'
        ? 'border-l-red-500'
        : task.priority === 'medium'
          ? 'border-l-amber-500'
          : task.status === 'in_progress'
            ? 'border-l-indigo-500'
            : 'border-l-zinc-300 dark:border-l-transparent';

  function handleDragOver(e: DragEvent) {
    if (!draggable) return;
    e.preventDefault();
    setDragOver(true);
  }

  return (
    <div
      draggable={draggable}
      onDragStart={(e) => {
        if (!draggable) return;
        e.dataTransfer.setData('text/plain', task.id);
        onDragStart?.(task.id);
      }}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        if (!draggable) return;
        e.preventDefault();
        setDragOver(false);
        onDropOn?.(task.id);
      }}
      className={cn(
        'group rounded-xl border border-l-[3px] border-zinc-200/95 bg-white px-3.5 py-3 shadow-[0_1px_2px_rgb(15_23_42/0.04)] ring-1 ring-zinc-950/[0.02] transition-all duration-150 hover:border-zinc-300 hover:shadow-[0_4px_12px_-4px_rgb(15_23_42/0.09)] dark:border-zinc-800/90 dark:bg-zinc-900/65 dark:shadow-2xs dark:ring-0 dark:backdrop-blur-xs dark:hover:border-zinc-700',
        accentBorder,
        task.done && 'bg-zinc-100/75 opacity-75 shadow-none dark:bg-zinc-900/30 dark:opacity-70',
        dragOver && 'ring-2 ring-indigo-500/50',
      )}
    >
      <div className="flex items-start gap-3">
        {/* Tactile animated checkbox */}
        <button
          type="button"
          role="checkbox"
          aria-checked={task.done}
          aria-label={task.done ? 'Снять отметку' : 'Отметить выполненным'}
          onClick={(e) => onToggle(task.id, e)}
          className={cn(
            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
            task.done
              ? 'animate-check border-emerald-500 bg-emerald-500 text-white shadow-xs'
              : 'border-zinc-300 bg-white hover:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-indigo-400',
          )}
        >
          {task.done && '✓'}
        </button>

        {/* Body */}
        <div className="min-w-0 flex-1 cursor-pointer" onClick={() => onEdit(task)}>
          <div className="flex items-start gap-1.5">
            {task.emoji && <span className="text-sm leading-snug">{task.emoji}</span>}
            <p
              className={cn(
                'break-words text-sm leading-snug transition-colors',
                task.done
                  ? 'text-zinc-400 line-through decoration-zinc-400 decoration-[1.5px] dark:text-zinc-500 dark:decoration-zinc-500'
                  : 'font-medium text-zinc-900 dark:text-zinc-100',
              )}
            >
              {task.title}
            </p>
          </div>

          {task.note && (
            <p className="mt-0.5 line-clamp-1 text-xs text-zinc-500 dark:text-zinc-400">{task.note}</p>
          )}

          {(task.priority !== 'normal' ||
            task.status === 'in_progress' ||
            due ||
            task.recurrence !== 'none' ||
            task.subtasks.length > 0 ||
            (showListBadge && list)) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {task.status === 'in_progress' && !task.done && (
                <span className="ui-badge border-indigo-200/80 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  ⚡ В процессе
                </span>
              )}
              {task.priority === 'high' && (
                <span className="ui-badge gap-1.5 border-red-200/80 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  <PriorityMeter priority="high" />
                  <span>Высокий</span>
                </span>
              )}
              {task.priority === 'medium' && (
                <span className="ui-badge gap-1.5 border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                  <PriorityMeter priority="medium" />
                  <span>Средний</span>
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
                  {due.overdue && !task.done ? '⚠️' : '📅'} {due.label}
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
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setExpanded((v) => !v);
                  }}
                  className="ui-badge border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 cursor-pointer"
                  title="Раскрыть шаги"
                >
                  ☑️ {subDone}/{task.subtasks.length} {expanded ? '▴' : '▾'}
                </button>
              )}
              {showListBadge && list && (
                <span className="ui-badge border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: list.color }} />
                  {list.emoji} {list.name}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Hover actions */}
        <div className="flex shrink-0 items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          {!task.done && (
            <button
              type="button"
              onClick={() => onSetStatus(task.id, task.status === 'in_progress' ? 'todo' : 'in_progress')}
              title={task.status === 'in_progress' ? 'Снять статус «В процессе»' : 'Взять в работу'}
              className={cn(
                'ui-btn-ghost h-7 w-7 p-0 text-sm',
                task.status === 'in_progress' && 'bg-indigo-500/10',
              )}
            >
              ⚡
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleImportant(task.id)}
            title={task.important ? 'Убрать из важных' : 'В важные'}
            className={cn(
              'ui-btn-ghost h-7 w-7 p-0 text-sm',
              task.important ? 'opacity-100' : 'grayscale opacity-50 hover:grayscale-0 hover:opacity-100',
            )}
          >
            ⭐
          </button>
          <button
            type="button"
            onClick={() => onEdit(task)}
            title="Редактировать"
            className="ui-btn-ghost h-7 w-7 p-0 text-sm"
          >
            ✏️
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            title="Удалить"
            className="ui-btn-ghost h-7 w-7 p-0 text-sm hover:bg-red-50 dark:hover:bg-red-950/50"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* Inline expandable subtasks */}
      {expanded && task.subtasks.length > 0 && (
        <div className="animate-fade-up mt-3 ml-8 space-y-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/80">
          {task.subtasks.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => onToggleSubtask(task.id, st.id)}
              className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs transition hover:bg-zinc-100/70 dark:hover:bg-zinc-800/60 cursor-pointer"
            >
              <span
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold',
                  st.done
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : 'border-zinc-300 dark:border-zinc-600',
                )}
              >
                {st.done && '✓'}
              </span>
              <span className={cn(st.done ? 'text-zinc-400 line-through' : 'text-zinc-700 dark:text-zinc-300')}>
                {st.title}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
