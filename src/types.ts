export type Priority = 'normal' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type Recurrence = 'none' | 'daily' | 'weekdays' | 'weekly';
export type AccentId = 'indigo' | 'emerald' | 'amber' | 'rose' | 'zinc';

export type SmartView = 'today' | 'inbox' | 'upcoming' | 'important' | 'completed' | 'stats';
export type ViewId = SmartView | `list:${string}`;

export type FilterMode = 'all' | 'active' | 'done';
export type SortMode = 'manual' | 'priority' | 'date';
export type LayoutMode = 'list' | 'board';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  note: string;
  done: boolean;
  status: TaskStatus;
  important: boolean;
  priority: Priority;
  /** null = Входящие (Inbox) */
  listId: string | null;
  /** YYYY-MM-DD or null */
  dueDate: string | null;
  /** optional HH:MM */
  dueTime?: string | null;
  recurrence: Recurrence;
  emoji?: string;
  subtasks: Subtask[];
  order: number;
  createdAt: number;
  completedAt: number | null;
}

export interface CustomList {
  id: string;
  name: string;
  emoji: string;
  color: string;
}

export interface UserPrefs {
  dailyGoal: number;
  accent: AccentId;
}

export interface ToastItem {
  id: string;
  text: string;
  undo?: () => void;
}
