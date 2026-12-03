import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { AccentId, UserPrefs } from '../types';
import { ACCENTS, cn, plural, todayISO } from '../utils';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  prefs: UserPrefs;
  onUpdatePrefs: (patch: Partial<UserPrefs>) => void;
  onExport: () => string;
  onImport: (jsonText: string) => boolean;
  onNotify: (msg: string) => void;
  canInstall: boolean;
  onInstall: () => void;
}

const GOAL_PRESETS = [3, 5, 8, 10];
const ACCENT_ORDER: AccentId[] = ['indigo', 'emerald', 'amber', 'rose', 'zinc'];

export function SettingsModal({
  open,
  onClose,
  prefs,
  onUpdatePrefs,
  onExport,
  onImport,
  onNotify,
  canInstall,
  onInstall,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  function handleExport() {
    const content = onExport();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moi-plan-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('📤 Резервная копия сохранена в файл');
  }

  function handleFileChange(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImport(String(reader.result ?? ''));
      if (ok) {
        onNotify('📥 Данные успешно восстановлены!');
        onClose();
      } else {
        onNotify('⚠️ Не удалось прочитать файл — проверьте формат JSON');
      }
    };
    reader.readAsText(file);
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="animate-fade-up w-full max-w-md overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        <header className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <span className="text-base">⚙️</span>
            <h3 className="text-sm font-semibold">Настройки и резервная копия</h3>
          </div>
          <button type="button" onClick={onClose} className="ui-btn-ghost h-8 w-8 p-0 text-sm" aria-label="Закрыть">
            ✖️
          </button>
        </header>

        <div className="space-y-5 p-5 text-sm">
          {/* Daily Goal */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">🏆 Дневная цель</label>
              <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                {prefs.dailyGoal} {plural(prefs.dailyGoal, 'план', 'плана', 'планов')} в день
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {GOAL_PRESETS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onUpdatePrefs({ dailyGoal: g })}
                  className={cn(
                    'flex-1 rounded-lg border py-1.5 text-xs font-medium transition cursor-pointer',
                    prefs.dailyGoal === g
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                      : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900',
                  )}
                >
                  {g}
                </button>
              ))}
              <div className="flex items-center rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                <button
                  type="button"
                  onClick={() => onUpdatePrefs({ dailyGoal: Math.max(1, prefs.dailyGoal - 1) })}
                  className="px-2 py-1 text-xs hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  −
                </button>
                <span className="w-7 text-center text-xs font-semibold tabular-nums">{prefs.dailyGoal}</span>
                <button
                  type="button"
                  onClick={() => onUpdatePrefs({ dailyGoal: Math.min(30, prefs.dailyGoal + 1) })}
                  className="px-2 py-1 text-xs hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-400">
              Цель отображается пунктирной линией 🏆 на диаграмме активности.
            </p>
          </div>

          {/* Accent Color */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              🎨 Акцентный цвет
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {ACCENT_ORDER.map((id) => {
                const a = ACCENTS[id];
                const active = prefs.accent === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdatePrefs({ accent: id })}
                    className={cn(
                      'flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-medium transition cursor-pointer',
                      active
                        ? 'border-zinc-900 bg-zinc-50 shadow-2xs dark:border-zinc-200 dark:bg-zinc-900'
                        : 'border-zinc-200/90 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700',
                    )}
                  >
                    <span className="h-5 w-5 rounded-full shadow-xs" style={{ background: a.gradient }} />
                    <span className="truncate">{a.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Backup JSON */}
          <div className="border-t border-zinc-200/80 pt-4 dark:border-zinc-800">
            <label className="mb-2 block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              💾 Резервная копия данных
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={handleExport} className="ui-btn-outline h-9 text-xs">
                📤 Экспорт JSON
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className="ui-btn-outline h-9 text-xs">
                📥 Импорт JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileChange(file);
                  e.target.value = '';
                }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-400">
              Сохраняет все списки, планы, настройки и историю диаграммы в один файл.
            </p>
          </div>

          {/* PWA Install */}
          <div className="border-t border-zinc-200/80 pt-4 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">📲 Приложение (PWA)</p>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  {canInstall
                    ? 'Установите «Мой план» как отдельное приложение.'
                    : 'Можно установить через значок установки в адресной строке браузера.'}
                </p>
              </div>
              {canInstall && (
                <button type="button" onClick={onInstall} className="ui-btn-primary h-8 shrink-0 px-3 text-xs">
                  📲 Установить
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
