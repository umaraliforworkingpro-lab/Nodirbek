import { useEffect, useState } from 'react';
import type { AccentId, CustomList, Priority, Recurrence, Task, TaskStatus, UserPrefs } from './types';
import { addDaysISO, nextRecurrenceDate, todayISO, tomorrowISO, uid } from './utils';

const STORAGE_KEY = 'plan-todo-v2';
const LEGACY_KEY = 'plan-todo-v1';

interface PersistedData {
  lists: CustomList[];
  tasks: Task[];
  history: Record<string, number>;
  prefs: UserPrefs;
}

const DEFAULT_PREFS: UserPrefs = {
  dailyGoal: 5,
  accent: 'indigo',
};

function createSeedHistory(todayDone: number): Record<string, number> {
  return {
    [addDaysISO(-6)]: 3,
    [addDaysISO(-5)]: 5,
    [addDaysISO(-4)]: 2,
    [addDaysISO(-3)]: 4,
    [addDaysISO(-2)]: 6,
    [addDaysISO(-1)]: 4,
    [todayISO()]: todayDone,
  };
}

function createSeedData(): PersistedData {
  const today = todayISO();
  const tomorrow = tomorrowISO();
  const in3Days = addDaysISO(3);
  const workId = 'list-work';
  const homeId = 'list-home';
  const studyId = 'list-study';
  const shopId = 'list-shop';

  const lists: CustomList[] = [
    { id: workId, name: 'Работа', emoji: '💼', color: '#6366f1' },
    { id: homeId, name: 'Дом', emoji: '🏠', color: '#10b981' },
    { id: studyId, name: 'Учёба', emoji: '📚', color: '#0ea5e9' },
    { id: shopId, name: 'Покупки', emoji: '🛒', color: '#f59e0b' },
  ];

  const now = Date.now();
  const tasks: Task[] = [
    {
      id: uid(),
      title: 'Составить план на неделю и выделить главные цели',
      note: 'Сфокусироваться на 3 ключевых задачах, второстепенное перенести.',
      done: false,
      status: 'in_progress',
      important: true,
      priority: 'high',
      listId: workId,
      dueDate: today,
      dueTime: '11:00',
      recurrence: 'weekly',
      emoji: '🎯',
      subtasks: [
        { id: uid(), title: 'Проверить дедлайны по проектам', done: true },
        { id: uid(), title: 'Распределить задачи по дням', done: true },
        { id: uid(), title: 'Согласовать план с командой', done: false },
      ],
      order: 0,
      createdAt: now - 50000,
      completedAt: null,
    },
    {
      id: uid(),
      title: 'Созвон по дизайну главной страницы',
      note: 'Подготовить 2 референса и список вопросов по анимациям.',
      done: false,
      status: 'todo',
      important: true,
      priority: 'medium',
      listId: workId,
      dueDate: today,
      dueTime: '15:00',
      recurrence: 'none',
      emoji: '📞',
      subtasks: [],
      order: 1,
      createdAt: now - 40000,
      completedAt: null,
    },
    {
      id: uid(),
      title: 'Тренировка 40 минут и растяжка',
      note: 'Кардио + спина, не забыть воду.',
      done: false,
      status: 'todo',
      important: false,
      priority: 'normal',
      listId: homeId,
      dueDate: today,
      dueTime: '19:00',
      recurrence: 'daily',
      emoji: '🏃',
      subtasks: [],
      order: 2,
      createdAt: now - 35000,
      completedAt: null,
    },
    {
      id: uid(),
      title: 'Прочитать 25 страниц книги по дизайну',
      note: 'Глава про визуальную иерархию и микро-взаимодействия.',
      done: false,
      status: 'todo',
      important: false,
      priority: 'normal',
      listId: studyId,
      dueDate: today,
      dueTime: null,
      recurrence: 'daily',
      emoji: '📖',
      subtasks: [],
      order: 3,
      createdAt: now - 30000,
      completedAt: null,
    },
    {
      id: uid(),
      title: 'Купить продукты на ужин и кофе',
      note: '',
      done: false,
      status: 'todo',
      important: false,
      priority: 'normal',
      listId: shopId,
      dueDate: tomorrow,
      dueTime: null,
      recurrence: 'none',
      emoji: '🛒',
      subtasks: [
        { id: uid(), title: 'Авокадо и зелень', done: false },
        { id: uid(), title: 'Кофе в зёрнах', done: true },
        { id: uid(), title: 'Овсяное молоко', done: false },
      ],
      order: 4,
      createdAt: now - 20000,
      completedAt: null,
    },
    {
      id: uid(),
      title: 'Подготовить презентацию к пятнице',
      note: 'Собрать метрики за месяц и оформить слайды.',
      done: false,
      status: 'todo',
      important: false,
      priority: 'medium',
      listId: workId,
      dueDate: in3Days,
      dueTime: null,
      recurrence: 'none',
      emoji: '🚀',
      subtasks: [],
      order: 5,
      createdAt: now - 15000,
      completedAt: null,
    },
    {
      id: uid(),
      title: 'Утренний кофе и разбор почты',
      note: 'Ответить на все срочные сообщения до 10:00.',
      done: true,
      status: 'done',
      important: false,
      priority: 'normal',
      listId: workId,
      dueDate: today,
      dueTime: '09:30',
      recurrence: 'none',
      emoji: '☕',
      subtasks: [],
      order: 6,
      createdAt: now - 60000,
      completedAt: now - 10000,
    },
    {
      id: uid(),
      title: 'Идея: спланировать поездку на выходные',
      note: 'Посмотреть уютные домики за городом.',
      done: false,
      status: 'todo',
      important: false,
      priority: 'normal',
      listId: null,
      dueDate: null,
      dueTime: null,
      recurrence: 'none',
      emoji: '💡',
      subtasks: [],
      order: 7,
      createdAt: now - 10000,
      completedAt: null,
    },
  ];

  return { lists, tasks, history: createSeedHistory(1), prefs: DEFAULT_PREFS };
}

function normalizeData(raw: unknown): PersistedData | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as {
    lists?: Partial<CustomList>[];
    tasks?: Partial<Task>[];
    history?: Record<string, number>;
    prefs?: Partial<UserPrefs>;
  };
  if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.lists)) return null;
  const colors = ['#6366f1', '#10b981', '#0ea5e9', '#f59e0b', '#ec4899', '#8b5cf6'];
  const validRec = new Set<Recurrence>(['none', 'daily', 'weekdays', 'weekly']);
  const validAccents = new Set<AccentId>(['indigo', 'emerald', 'amber', 'rose', 'zinc']);

  const tasks: Task[] = parsed.tasks.map((t, i) => ({
    id: t.id ?? uid(),
    title: t.title ?? '',
    note: t.note ?? '',
    done: !!t.done,
    status: t.status ?? (t.done ? 'done' : 'todo'),
    important: !!t.important,
    priority: t.priority ?? 'normal',
    listId: t.listId ?? null,
    dueDate: t.dueDate ?? null,
    dueTime: t.dueTime ?? null,
    recurrence: t.recurrence && validRec.has(t.recurrence) ? t.recurrence : 'none',
    emoji: t.emoji,
    subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
    order: t.order ?? i,
    createdAt: t.createdAt ?? Date.now(),
    completedAt: t.completedAt ?? null,
  }));

  const today = todayISO();
  const todayDone = tasks.filter(
    (t) =>
      t.done &&
      (t.dueDate === today || (t.completedAt && new Date(t.completedAt).toDateString() === new Date().toDateString())),
  ).length;

  const dailyGoal =
    typeof parsed.prefs?.dailyGoal === 'number' && parsed.prefs.dailyGoal >= 1 && parsed.prefs.dailyGoal <= 50
      ? Math.round(parsed.prefs.dailyGoal)
      : DEFAULT_PREFS.dailyGoal;
  const accent: AccentId =
    parsed.prefs?.accent && validAccents.has(parsed.prefs.accent) ? parsed.prefs.accent : DEFAULT_PREFS.accent;

  return {
    lists: parsed.lists.map((l, i) => ({
      id: l.id ?? uid(),
      name: l.name ?? 'Список',
      emoji: l.emoji ?? '📁',
      color: l.color ?? colors[i % colors.length],
    })),
    tasks,
    history: parsed.history && typeof parsed.history === 'object' ? parsed.history : createSeedHistory(todayDone),
    prefs: { dailyGoal, accent },
  };
}

function loadInitial(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const normalized = normalizeData(JSON.parse(raw));
      if (normalized) return normalized;
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const normalized = normalizeData(JSON.parse(legacy));
      if (normalized) return normalized;
    }
  } catch {
    /* ignore */
  }
  return createSeedData();
}

function adjustTodayHistory(history: Record<string, number>, delta: number): Record<string, number> {
  if (!delta) return history;
  const today = todayISO();
  return { ...history, [today]: Math.max(0, (history[today] ?? 0) + delta) };
}

function spawnNextRecurring(task: Task, minOrder: number): Task {
  return {
    ...task,
    id: uid(),
    done: false,
    status: 'todo',
    dueDate: nextRecurrenceDate(task.recurrence, task.dueDate),
    subtasks: task.subtasks.map((s) => ({ ...s, id: uid(), done: false })),
    order: minOrder - 1,
    createdAt: Date.now(),
    completedAt: null,
  };
}

export function usePlanner() {
  const [data, setData] = useState<PersistedData>(loadInitial);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* ignore quota */
    }
  }, [data]);

  function addTask(input: {
    title: string;
    listId: string | null;
    dueDate: string | null;
    dueTime?: string | null;
    priority: Priority;
    recurrence?: Recurrence;
    important?: boolean;
    emoji?: string;
    status?: TaskStatus;
  }): Task {
    const minOrder = data.tasks.reduce((m, t) => Math.min(m, t.order), 0);
    const status = input.status ?? 'todo';
    const task: Task = {
      id: uid(),
      title: input.title.trim(),
      note: '',
      done: status === 'done',
      status,
      important: !!input.important || input.priority === 'high',
      priority: input.priority,
      listId: input.listId,
      dueDate: input.dueDate,
      dueTime: input.dueTime ?? null,
      recurrence: input.recurrence ?? 'none',
      emoji: input.emoji,
      subtasks: [],
      order: minOrder - 1,
      createdAt: Date.now(),
      completedAt: status === 'done' ? Date.now() : null,
    };
    setData((prev) => {
      const today = todayISO();
      return {
        ...prev,
        tasks: [task, ...prev.tasks],
        history:
          status === 'done' ? { ...prev.history, [today]: (prev.history[today] ?? 0) + 1 } : prev.history,
      };
    });
    return task;
  }

  function toggleTask(id: string): { becameDone: boolean; nextDue: string | null } {
    const existing = data.tasks.find((t) => t.id === id);
    const becameDone = existing ? !existing.done : false;
    const nextDue =
      becameDone && existing && existing.recurrence !== 'none'
        ? nextRecurrenceDate(existing.recurrence, existing.dueDate)
        : null;

    setData((prev) => {
      let delta = 0;
      let spawned: Task | null = null;
      const minOrder = prev.tasks.reduce((m, t) => Math.min(m, t.order), 0);

      const nextTasks = prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const nowDone = !t.done;
        delta = nowDone ? 1 : -1;
        if (nowDone && t.recurrence !== 'none') {
          spawned = spawnNextRecurring(t, minOrder);
        }
        return {
          ...t,
          done: nowDone,
          status: nowDone ? ('done' as const) : ('todo' as const),
          completedAt: nowDone ? Date.now() : null,
          // Keep recurrence only on the newly spawned future instance so unchecking doesn't duplicate
          recurrence: nowDone && t.recurrence !== 'none' ? ('none' as const) : t.recurrence,
        };
      });

      return {
        ...prev,
        tasks: spawned ? [spawned, ...nextTasks] : nextTasks,
        history: adjustTodayHistory(prev.history, delta),
      };
    });

    return { becameDone, nextDue };
  }

  function setTaskStatus(id: string, status: TaskStatus): { nextDue: string | null } {
    const existing = data.tasks.find((t) => t.id === id);
    const willSpawn = !!existing && !existing.done && status === 'done' && existing.recurrence !== 'none';
    const nextDue = willSpawn ? nextRecurrenceDate(existing!.recurrence, existing!.dueDate) : null;

    setData((prev) => {
      let delta = 0;
      let spawned: Task | null = null;
      const minOrder = prev.tasks.reduce((m, t) => Math.min(m, t.order), 0);

      const nextTasks = prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const wasDone = t.done;
        const nowDone = status === 'done';
        if (!wasDone && nowDone) delta = 1;
        else if (wasDone && !nowDone) delta = -1;
        if (!wasDone && nowDone && t.recurrence !== 'none') {
          spawned = spawnNextRecurring(t, minOrder);
        }
        return {
          ...t,
          status,
          done: nowDone,
          completedAt: nowDone ? (t.completedAt ?? Date.now()) : null,
          recurrence: !wasDone && nowDone && t.recurrence !== 'none' ? ('none' as const) : t.recurrence,
        };
      });

      return {
        ...prev,
        tasks: spawned ? [spawned, ...nextTasks] : nextTasks,
        history: adjustTodayHistory(prev.history, delta),
      };
    });

    return { nextDue };
  }

  function updateTask(id: string, patch: Partial<Task>) {
    setData((prev) => {
      let delta = 0;
      let spawned: Task | null = null;
      const minOrder = prev.tasks.reduce((m, t) => Math.min(m, t.order), 0);

      const nextTasks = prev.tasks.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch };
        if (patch.done !== undefined && patch.status === undefined) {
          next.status = patch.done ? 'done' : t.status === 'done' ? 'todo' : t.status;
          next.completedAt = patch.done ? Date.now() : null;
        }
        if (patch.status !== undefined && patch.done === undefined) {
          next.done = patch.status === 'done';
          next.completedAt = patch.status === 'done' ? (t.completedAt ?? Date.now()) : null;
        }
        if (!t.done && next.done) {
          delta = 1;
          if (next.recurrence !== 'none') {
            spawned = spawnNextRecurring(next, minOrder);
            next.recurrence = 'none';
          }
        } else if (t.done && !next.done) {
          delta = -1;
        }
        return next;
      });
      return {
        ...prev,
        tasks: spawned ? [spawned, ...nextTasks] : nextTasks,
        history: adjustTodayHistory(prev.history, delta),
      };
    });
  }

  function rolloverTodayToTomorrow(): { count: number; undo: () => void } {
    const today = todayISO();
    const tomorrow = tomorrowISO();
    const affected = data.tasks.filter((t) => !t.done && t.dueDate === today);
    if (!affected.length) return { count: 0, undo: () => {} };
    const prevDates = new Map(affected.map((t) => [t.id, t.dueDate]));
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (prevDates.has(t.id) ? { ...t, dueDate: tomorrow } : t)),
    }));
    return {
      count: affected.length,
      undo: () => {
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (prevDates.has(t.id) ? { ...t, dueDate: prevDates.get(t.id)! } : t)),
        }));
      },
    };
  }

  function moveOverdueToToday(): { count: number; undo: () => void } {
    const today = todayISO();
    const affected = data.tasks.filter((t) => !t.done && t.dueDate !== null && t.dueDate < today);
    if (!affected.length) return { count: 0, undo: () => {} };
    const prevDates = new Map(affected.map((t) => [t.id, t.dueDate]));
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (prevDates.has(t.id) ? { ...t, dueDate: today } : t)),
    }));
    return {
      count: affected.length,
      undo: () => {
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (prevDates.has(t.id) ? { ...t, dueDate: prevDates.get(t.id)! } : t)),
        }));
      },
    };
  }

  function reorderTask(dragId: string, targetId: string) {
    if (dragId === targetId) return;
    setData((prev) => {
      const sorted = [...prev.tasks].sort((a, b) => a.order - b.order);
      const fromIdx = sorted.findIndex((t) => t.id === dragId);
      const toIdx = sorted.findIndex((t) => t.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = sorted.splice(fromIdx, 1);
      sorted.splice(toIdx, 0, moved);
      return {
        ...prev,
        tasks: sorted.map((t, idx) => ({ ...t, order: idx })),
      };
    });
  }

  function deleteTask(id: string): Task | undefined {
    const found = data.tasks.find((t) => t.id === id);
    if (!found) return undefined;
    setData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    return found;
  }

  function restoreTask(task: Task) {
    setData((prev) => ({
      ...prev,
      tasks: [task, ...prev.tasks.filter((t) => t.id !== task.id)],
    }));
  }

  function clearCompleted(ids: string[]): Task[] {
    const idSet = new Set(ids);
    const removed = data.tasks.filter((t) => idSet.has(t.id) && t.done);
    if (!removed.length) return [];
    setData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => !(idSet.has(t.id) && t.done)) }));
    return removed;
  }

  function restoreMany(tasks: Task[]) {
    setData((prev) => {
      const existing = new Set(prev.tasks.map((t) => t.id));
      return { ...prev, tasks: [...tasks.filter((t) => !existing.has(t.id)), ...prev.tasks] };
    });
  }

  function addList(name: string, emoji: string, color: string): CustomList {
    const list: CustomList = { id: uid(), name: name.trim(), emoji, color };
    setData((prev) => ({ ...prev, lists: [...prev.lists, list] }));
    return list;
  }

  function deleteList(id: string) {
    setData((prev) => ({
      ...prev,
      lists: prev.lists.filter((l) => l.id !== id),
      tasks: prev.tasks.map((t) => (t.listId === id ? { ...t, listId: null } : t)),
    }));
  }

  function updatePrefs(patch: Partial<UserPrefs>) {
    setData((prev) => ({ ...prev, prefs: { ...prev.prefs, ...patch } }));
  }

  function resetHistory() {
    const today = todayISO();
    const todayDone = data.tasks.filter(
      (t) =>
        t.done &&
        (t.dueDate === today || (t.completedAt && new Date(t.completedAt).toDateString() === new Date().toDateString())),
    ).length;
    setData((prev) => ({ ...prev, history: { [today]: todayDone } }));
  }

  function exportBackup(): string {
    return JSON.stringify(
      {
        app: 'moi-plan',
        version: 2,
        exportedAt: new Date().toISOString(),
        lists: data.lists,
        tasks: data.tasks,
        history: data.history,
        prefs: data.prefs,
      },
      null,
      2,
    );
  }

  function importBackup(jsonText: string): boolean {
    try {
      const parsed = JSON.parse(jsonText);
      const normalized = normalizeData(parsed);
      if (!normalized) return false;
      setData(normalized);
      return true;
    } catch {
      return false;
    }
  }

  return {
    lists: data.lists,
    tasks: data.tasks,
    history: data.history,
    prefs: data.prefs,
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
  };
}
