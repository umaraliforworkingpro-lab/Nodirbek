import { useEffect, useState } from 'react';
import type { CustomList, Priority, Recurrence, Subtask, Task, TaskStatus } from '../types';
import { cn, RECURRENCE_META, TASK_EMOJIS, todayISO, tomorrowISO, uid } from '../utils';
import { PRIORITY_INFO, PriorityMeter } from './PriorityMeter';

interface TaskSheetProps {
  task: Task | null;
  lists: CustomList[];
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<Task>) => void;
  onDelete: (id: string) => void;
}

export function TaskSheet({ task, lists, onClose, onUpdate, onDelete }: TaskSheetProps) {
  const [newSub, setNewSub] = useState('');

  useEffect(() => {
    setNewSub('');
  }, [task?.id]);

  useEffect(() => {
    if (!task) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [task, onClose]);

  if (!task) return null;

  const today = todayISO();
  const tomorrow = tomorrowISO();

  function addSubtask() {
    if (!task || !newSub.trim()) return;
    const next: Subtask[] = [...task.subtasks, { id: uid(), title: newSub.trim(), done: false }];
    onUpdate(task.id, { subtasks: next });
    setNewSub('');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="animate-sheet flex h-full w-full max-w-md flex-col border-l border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#09090b]">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <span className="text-base">{task.emoji || '📝'}</span>
            <h3 className="text-sm font-semibold">Редактирование плана</h3>
          </div>
          <button type="button" onClick={onClose} className="ui-btn-ghost h-8 w-8 p-0 text-sm" aria-label="Закрыть">
            ✖️
          </button>
        </header>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Done + Title */}
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => onUpdate(task.id, { done: !task.done })}
              className={cn(
                'mt-2 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition-all cursor-pointer',
                task.done
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'border-zinc-300 dark:border-zinc-700',
              )}
            >
              {task.done && '✓'}
            </button>
            <input
              value={task.title}
              onChange={(e) => onUpdate(task.id, { title: e.target.value })}
              placeholder="Название плана"
              className={cn(
                'ui-input font-medium',
                task.done && 'text-zinc-400 line-through dark:text-zinc-500',
              )}
            />
          </div>

          {/* Status */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">📌 Статус</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['todo', '📝', 'В планах'],
                  ['in_progress', '⚡', 'В процессе'],
                  ['done', '✅', 'Готово'],
                ] as [TaskStatus, string, string][]
              ).map(([st, em, label]) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onUpdate(task.id, { status: st })}
                  className={cn(
                    'rounded-lg border px-2 py-1.5 text-xs font-medium transition cursor-pointer',
                    task.status === st
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900',
                  )}
                >
                  {em} {label}
                </button>
              ))}
            </div>
          </div>

          {/* Emoji selector */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">✨ Эмодзи</label>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => onUpdate(task.id, { emoji: undefined })}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg border text-xs cursor-pointer',
                  !task.emoji
                    ? 'border-zinc-900 bg-zinc-100 dark:border-zinc-200 dark:bg-zinc-800'
                    : 'border-zinc-200 dark:border-zinc-800',
                )}
                title="Без эмодзи"
              >
                —
              </button>
              {TASK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => onUpdate(task.id, { emoji: em })}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg border text-base transition cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800',
                    task.emoji === em
                      ? 'border-zinc-900 bg-zinc-100 dark:border-zinc-200 dark:bg-zinc-800'
                      : 'border-zinc-200 dark:border-zinc-800',
                  )}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">🗒️ Заметка</label>
            <textarea
              rows={3}
              value={task.note}
              onChange={(e) => onUpdate(task.id, { note: e.target.value })}
              placeholder="Подробности, ссылки, мысли…"
              className="ui-input resize-y"
            />
          </div>

          {/* List & Priority */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">📁 Список</label>
              <select
                value={task.listId ?? ''}
                onChange={(e) => onUpdate(task.id, { listId: e.target.value || null })}
                className="ui-input bg-white dark:bg-zinc-900"
              >
                <option value="">📥 Входящие</option>
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.emoji} {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                🎚️ Сложность / приоритет
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(['normal', 'medium', 'high'] as Priority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onUpdate(task.id, { priority: p })}
                    title={PRIORITY_INFO[p].shortDesc}
                    className={cn(
                      'flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 text-[11px] font-medium transition cursor-pointer',
                      task.priority === p
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900',
                    )}
                  >
                    <PriorityMeter priority={p} />
                    <span>{PRIORITY_INFO[p].label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Due date & time */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">📅 Срок и время</label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdate(task.id, { dueDate: today })}
                className={cn(
                  'ui-btn-outline h-8 px-2.5 text-xs',
                  task.dueDate === today &&
                    'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800 hover:text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 dark:hover:text-zinc-900',
                )}
              >
                ☀️ Сегодня
              </button>
              <button
                type="button"
                onClick={() => onUpdate(task.id, { dueDate: tomorrow })}
                className={cn(
                  'ui-btn-outline h-8 px-2.5 text-xs',
                  task.dueDate === tomorrow &&
                    'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800 hover:text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 dark:hover:text-zinc-900',
                )}
              >
                📆 Завтра
              </button>
              <input
                type="date"
                value={task.dueDate ?? ''}
                onChange={(e) => onUpdate(task.id, { dueDate: e.target.value || null })}
                className="ui-input h-8 w-auto text-xs"
              />
              {task.dueDate && (
                <>
                  <input
                    type="time"
                    value={task.dueTime ?? ''}
                    onChange={(e) => onUpdate(task.id, { dueTime: e.target.value || null })}
                    className="ui-input h-8 w-auto text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => onUpdate(task.id, { dueDate: null, dueTime: null })}
                    className="ui-btn-ghost h-8 px-2 text-xs"
                    title="Убрать дату"
                  >
                    ✖️
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Recurrence */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
              🔁 Повторяемость
            </label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(['none', 'daily', 'weekdays', 'weekly'] as Recurrence[]).map((rec) => (
                <button
                  key={rec}
                  type="button"
                  onClick={() =>
                    onUpdate(task.id, {
                      recurrence: rec,
                      dueDate: rec !== 'none' && !task.dueDate ? today : task.dueDate,
                    })
                  }
                  className={cn(
                    'rounded-lg border px-2 py-1.5 text-[11px] font-medium transition cursor-pointer',
                    task.recurrence === rec
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                      : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900',
                  )}
                >
                  {rec === 'none' ? 'Нет' : RECURRENCE_META[rec].short}
                </button>
              ))}
            </div>
          </div>

          {/* Subtasks */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
              ☑️ Шаги / Подзадачи ({task.subtasks.filter((s) => s.done).length}/{task.subtasks.length})
            </label>
            <div className="space-y-1.5">
              {task.subtasks.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center gap-2.5 rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate(task.id, {
                        subtasks: task.subtasks.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x)),
                      })
                    }
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold transition cursor-pointer',
                      st.done
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-zinc-300 dark:border-zinc-700',
                    )}
                  >
                    {st.done && '✓'}
                  </button>
                  <span
                    className={cn(
                      'flex-1 text-sm',
                      st.done && 'text-zinc-400 line-through dark:text-zinc-500',
                    )}
                  >
                    {st.title}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdate(task.id, { subtasks: task.subtasks.filter((x) => x.id !== st.id) })
                    }
                    className="text-xs opacity-50 hover:opacity-100 cursor-pointer"
                  >
                    ✖️
                  </button>
                </div>
              ))}

              <div className="flex gap-2">
                <input
                  value={newSub}
                  onChange={(e) => setNewSub(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSubtask();
                    }
                  }}
                  placeholder="Добавить шаг…"
                  className="ui-input h-8 text-xs"
                />
                <button type="button" onClick={addSubtask} className="ui-btn-outline h-8 px-2.5 text-xs">
                  ➕
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="flex items-center justify-between border-t border-zinc-200 px-5 py-3 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => {
              onDelete(task.id);
              onClose();
            }}
            className="ui-btn-ghost text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/50"
          >
            🗑️ Удалить план
          </button>
          <button type="button" onClick={onClose} className="ui-btn-primary h-8 px-4 text-xs">
            Готово
          </button>
        </footer>
      </div>
    </div>
  );
}
