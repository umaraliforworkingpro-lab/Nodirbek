import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Task } from '../types';
import { cn, todayISO } from '../utils';

type TimerMode = 'focus' | 'short' | 'long';

interface FocusPillProps {
  tasks: Task[];
  onCompleteTask?: (id: string) => void;
  onNotify?: (msg: string) => void;
}

const FOCUS_PRESETS = [15, 25, 45, 60];
const BREAK_PRESETS: Record<'short' | 'long', number> = { short: 5, long: 15 };
const SESSIONS_KEY = 'plan-focus-sessions';

function playSoftBell() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const notes = [659.25, 880, 1046.5];
    const t0 = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = t0 + i * 0.16;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  } catch {
    /* WebAudio unavailable */
  }
}

function loadTodaySessions(): number {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date: string; count: number };
    return parsed.date === todayISO() ? parsed.count : 0;
  } catch {
    return 0;
  }
}

export function FocusPill({ tasks, onCompleteTask, onNotify }: FocusPillProps) {
  const [open, setOpen] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [mode, setMode] = useState<TimerMode>('focus');
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [customMin, setCustomMin] = useState('25');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sound, setSound] = useState(true);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [sessionsToday, setSessionsToday] = useState(loadTodaySessions);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 60, left: 16 });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const endAtRef = useRef<number | null>(null);
  const onNotifyRef = useRef(onNotify);
  onNotifyRef.current = onNotify;

  const totalSeconds = mode === 'focus' ? focusMinutes * 60 : BREAK_PRESETS[mode] * 60;

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popW = Math.min(320, window.innerWidth - 24);
    const idealLeft = rect.right - popW;
    const left = Math.max(12, Math.min(idealLeft, window.innerWidth - popW - 12));
    const top = rect.bottom + 8;
    setCoords({ top, left });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!triggerRef.current?.contains(target) && !popoverRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  // Accurate wall-clock countdown (no side effects inside state updaters)
  useEffect(() => {
    if (!running) {
      endAtRef.current = null;
      return;
    }
    endAtRef.current = Date.now() + secondsLeft * 1000;

    const id = setInterval(() => {
      if (!endAtRef.current) return;
      const rem = Math.ceil((endAtRef.current - Date.now()) / 1000);
      if (rem <= 0) {
        clearInterval(id);
        endAtRef.current = null;
        setRunning(false);
        if (sound) playSoftBell();
        if (mode === 'focus') {
          setSessionsToday((c) => {
            const next = c + 1;
            try {
              localStorage.setItem(SESSIONS_KEY, JSON.stringify({ date: todayISO(), count: next }));
            } catch {
              /* ignore */
            }
            return next;
          });
          onNotifyRef.current?.('🎉 Фокус-сессия завершена! Сделайте короткий перерыв 5 мин.');
          setMode('short');
          setSecondsLeft(BREAK_PRESETS.short * 60);
        } else {
          onNotifyRef.current?.('☕ Перерыв окончен — можно возвращаться к планам!');
          setMode('focus');
          setSecondsLeft(focusMinutes * 60);
        }
      } else {
        setSecondsLeft(rem);
      }
    }, 250);

    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, sound, focusMinutes]);

  // Update browser tab title while running
  useEffect(() => {
    if (!running) {
      document.title = 'My Planner — современный To-Do планировщик';
      return;
    }
    const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const s = String(secondsLeft % 60).padStart(2, '0');
    document.title = `${mode === 'focus' ? '🎯' : '☕'} ${m}:${s} · My Planner`;
    return () => {
      document.title = 'My Planner — современный To-Do планировщик';
    };
  }, [running, secondsLeft, mode]);

  function switchMode(next: TimerMode) {
    setMode(next);
    setRunning(false);
    setSecondsLeft((next === 'focus' ? focusMinutes : BREAK_PRESETS[next]) * 60);
  }

  function applyFocusMinutes(mins: number) {
    const clamped = Math.max(1, Math.min(120, Math.round(mins)));
    setFocusMinutes(clamped);
    setCustomMin(String(clamped));
    if (mode === 'focus') {
      setRunning(false);
      setSecondsLeft(clamped * 60);
    }
  }

  const minsStr = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsStr = String(secondsLeft % 60).padStart(2, '0');
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / Math.max(1, totalSeconds)));

  const activeTasks = tasks.filter((t) => !t.done);
  const selectedTask = activeTasks.find((t) => t.id === selectedTaskId);

  const ringRadius = 46;
  const ringCirc = 2 * Math.PI * ringRadius;

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-all cursor-pointer',
          running
            ? mode === 'focus'
              ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 shadow-2xs dark:border-indigo-400/35 dark:bg-indigo-500/15 dark:text-indigo-300'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 shadow-2xs dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-300'
            : 'border-zinc-300/90 bg-white text-zinc-800 shadow-[0_1px_2px_rgb(15_23_42/0.05)] hover:border-zinc-400/90 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200 dark:shadow-none dark:hover:border-zinc-700',
        )}
        title="Таймер фокусировки — настройте время и работайте без отвлечений"
      >
        <span className={cn(running && 'animate-pulse')}>
          {running ? (mode === 'focus' ? '🎯' : '☕') : '⏱️'}
        </span>
        <span className="hidden sm:inline">{mode === 'focus' ? 'Фокус' : 'Перерыв'}</span>
        <span className="hidden text-zinc-300 dark:text-zinc-600 sm:inline">·</span>
        <span className="font-mono font-semibold tabular-nums">
          {minsStr}:{secsStr}
        </span>
        <span className="text-[10px] opacity-60">{open ? '▴' : '▾'}</span>
      </button>

      {/* Portal popover — immune to any parent backdrop-blur / stacking context / overflow */}
      {open &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: coords.top, left: coords.left }}
            className="animate-fade-up fixed z-[60] max-h-[calc(100vh-5rem)] w-80 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl dark:border-zinc-800 dark:bg-zinc-950"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-base">⏱️</span>
                <div>
                  <h3 className="text-sm font-semibold leading-tight">Таймер фокуса</h3>
                  <p className="text-[11px] text-zinc-400">Работа без отвлечений</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowInfo((v) => !v)}
                  className={cn(
                    'ui-btn-ghost h-7 px-2 text-xs',
                    showInfo && 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100',
                  )}
                  title="Как это работает?"
                >
                  🍅 ?
                </button>
                <button
                  type="button"
                  onClick={() => setSound((s) => !s)}
                  className="ui-btn-ghost h-7 w-7 p-0 text-sm"
                  title={sound ? 'Звуковой сигнал включён' : 'Звуковой сигнал выключен'}
                >
                  {sound ? '🔊' : '🔇'}
                </button>
              </div>
            </div>

            {showInfo && (
              <div className="animate-fade-up mt-3 rounded-xl border border-amber-200/70 bg-amber-50/70 p-2.5 text-[11px] leading-relaxed text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                <p className="font-semibold">🍅 Что такое метод Помодоро?</p>
                <p className="mt-1 opacity-90">
                  Вы выбираете одну задачу, ставите таймер (классика — 25 мин, но можно любое время) и работаете, не отвлекаясь. После сигнала — короткий перерыв 5 мин. Назван в честь кухонного таймера в виде помидора!
                </p>
              </div>
            )}

            {/* Mode tabs */}
            <div className="mt-3.5 grid grid-cols-3 gap-1 rounded-lg border border-zinc-200/80 bg-zinc-100/70 p-0.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
              {(
                [
                  ['focus', '🎯 Фокус'],
                  ['short', '☕ 5 мин'],
                  ['long', '🛋️ 15 мин'],
                ] as [TimerMode, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchMode(id)}
                  className={cn(
                    'rounded-md py-1.5 font-medium transition cursor-pointer',
                    mode === id
                      ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-zinc-50'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Circular timer */}
            <div className="my-4 flex flex-col items-center">
              <div className="relative flex h-28 w-28 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 104 104">
                  <circle
                    cx="52"
                    cy="52"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    className="text-zinc-100 dark:text-zinc-800"
                  />
                  <circle
                    cx="52"
                    cy="52"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringCirc * (1 - progress)}
                    className={cn(
                      'transition-all duration-500',
                      mode === 'focus' ? 'text-indigo-500' : 'text-emerald-500',
                    )}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                    {minsStr}:{secsStr}
                  </span>
                  <span className="text-[10px] font-medium text-zinc-400">
                    {running ? (mode === 'focus' ? 'Не отвлекайтесь' : 'Отдыхайте') : 'Готов'}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex w-full items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className={cn(
                    'ui-btn flex-1 py-2 text-xs font-semibold shadow-sm',
                    running
                      ? 'bg-amber-500 text-white hover:bg-amber-600'
                      : mode === 'focus'
                        ? 'bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700',
                  )}
                >
                  {running ? '⏸️ Пауза' : '▶️ Запустить'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setSecondsLeft(totalSeconds);
                  }}
                  className="ui-btn-outline h-8.5 px-3 text-xs"
                  title="Сбросить таймер"
                >
                  ↺ Сброс
                </button>
              </div>
            </div>

            {mode === 'focus' && (
              <div className="space-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
                <div className="flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span>⏳ Длительность фокуса</span>
                  <span className="text-[10px] text-zinc-400">25 мин = стандарт 🍅</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {FOCUS_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => applyFocusMinutes(m)}
                      className={cn(
                        'flex-1 rounded-lg border py-1 text-xs font-medium transition cursor-pointer',
                        focusMinutes === m
                          ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                          : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900',
                      )}
                    >
                      {m}м
                    </button>
                  ))}
                  <div className="flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-1.5 dark:border-zinc-800 dark:bg-zinc-900">
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={customMin}
                      onChange={(e) => {
                        setCustomMin(e.target.value);
                        const n = Number(e.target.value);
                        if (n >= 1 && n <= 120) applyFocusMinutes(n);
                      }}
                      className="w-9 bg-transparent py-1 text-center text-xs font-medium outline-none"
                      title="Своё время (в минутах)"
                    />
                    <span className="text-[10px] text-zinc-400">м</span>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-3 space-y-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800/80">
              <label className="block text-[11px] text-zinc-500 dark:text-zinc-400">
                📌 Над каким планом работаете?
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="ui-input h-8 flex-1 text-xs cursor-pointer"
                >
                  <option value="">Без привязки к плану</option>
                  {activeTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.emoji ? `${t.emoji} ` : ''}
                      {t.title}
                    </option>
                  ))}
                </select>
                {selectedTask && onCompleteTask && (
                  <button
                    type="button"
                    onClick={() => {
                      onCompleteTask(selectedTask.id);
                      setSelectedTaskId('');
                    }}
                    className="ui-btn-outline h-8 shrink-0 px-2 text-xs"
                    title="Отметить план выполненным"
                  >
                    ✅
                  </button>
                )}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-zinc-100 pt-2.5 text-[11px] text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
              <span>🍅 Фокус-сессий сегодня</span>
              <span className="font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">{sessionsToday}</span>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
