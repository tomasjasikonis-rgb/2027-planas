import { useEffect, useState } from 'react';
import { Check, Droplets, Flame, Plus, Trash2 } from 'lucide-react';
import { AppData, PersonDayLog, PersonRole, ViewMode, VisibilityScope } from '../../types';
import { createId } from '../../lib/storage';
import { ScopeBadge, ScopeSelector } from '../ScopeBadge';

interface ExpandedFocusesPanelProps {
  role: PersonRole;
  log: PersonDayLog;
  onUpdatePersonLog: (updater: (prev: PersonDayLog) => PersonDayLog) => void;
}

export function ExpandedFocusesPanel({ role, log, onUpdatePersonLog }: ExpandedFocusesPanelProps) {
  const [newFocusText, setNewFocusText] = useState('');

  return (
    <div className="space-y-4">
      {log.focuses.length < 3 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newFocusText.trim()) return;
            onUpdatePersonLog((prev) => ({
              ...prev,
              focuses: [...prev.focuses, { id: createId('foc'), text: newFocusText.trim(), done: false, owner: role }],
            }));
            setNewFocusText('');
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={newFocusText}
            onChange={(e) => setNewFocusText(e.target.value)}
            placeholder="Pridėti svarbiausią dienos fokusą (iki 3)..."
            className="input-field"
          />
          <button type="submit" disabled={!newFocusText.trim()} className="btn-primary shrink-0">
            <Plus className="w-4 h-4" />
            Pridėti
          </button>
        </form>
      )}
      <ul className="space-y-2.5">
        {log.focuses.map((f, idx) => (
          <li key={f.id} className="p-4 rounded-2xl border flex items-center gap-3" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
            <button
              type="button"
              onClick={() =>
                onUpdatePersonLog((prev) => ({
                  ...prev,
                  focuses: prev.focuses.map((item) => (item.id === f.id ? { ...item, done: !item.done } : item)),
                }))
              }
              className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: f.done ? 'var(--rest)' : 'transparent',
                borderColor: f.done ? 'var(--rest)' : 'var(--border-strong)',
                color: f.done ? 'var(--accent-contrast)' : 'var(--text-muted)',
              }}
            >
              {f.done ? <Check className="w-3.5 h-3.5" /> : <span className="text-xs font-bold">{idx + 1}</span>}
            </button>
            <input
              type="text"
              value={f.text}
              onChange={(e) =>
                onUpdatePersonLog((prev) => ({
                  ...prev,
                  focuses: prev.focuses.map((item) => (item.id === f.id ? { ...item, text: e.target.value } : item)),
                }))
              }
              className={`flex-1 bg-transparent outline-none text-sm font-medium ${f.done ? 'line-through opacity-55' : ''}`}
            />
            <button
              type="button"
              onClick={() =>
                onUpdatePersonLog((prev) => ({
                  ...prev,
                  focuses: prev.focuses.filter((item) => item.id !== f.id),
                }))
              }
              className="p-1.5 rounded-lg cursor-pointer"
              style={{ color: 'var(--danger)' }}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface ExpandedHabitsPanelProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  log: PersonDayLog;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onUpdatePersonLog: (updater: (prev: PersonDayLog) => PersonDayLog) => void;
}

export function ExpandedHabitsPanel({
  data,
  role,
  viewMode,
  onChangeViewMode,
  log,
  onUpdateData,
  onUpdatePersonLog,
}: ExpandedHabitsPanelProps) {
  const [newHabitText, setNewHabitText] = useState('');
  const [newHabitScope, setNewHabitScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  useEffect(() => {
    setNewHabitScope(viewMode === 'musu' ? 'bendras' : 'as');
  }, [viewMode]);

  const visibleHabits = (data.habits ?? []).filter((h) =>
    viewMode === 'as' ? h.scope === 'as' && h.owner === role : (h.scope === 'as' && h.owner === role) || h.scope === 'bendras'
  );
  const waterLiters = log.waterLiters ?? 0;
  const habitsDoneMap = log.habitsDone ?? {};

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newHabitText.trim()) return;
          onUpdateData((prev) => ({
            ...prev,
            habits: [...(prev.habits ?? []), { id: createId('hab'), title: newHabitText.trim(), scope: newHabitScope, owner: role, streakDays: 1 }],
          }));
          if (newHabitScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
          setNewHabitText('');
        }}
        className="p-4 rounded-2xl border flex flex-col sm:flex-row gap-2.5"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
      >
        <input
          type="text"
          value={newHabitText}
          onChange={(e) => setNewHabitText(e.target.value)}
          placeholder="Naujas kasdienis įprotis..."
          className="input-field flex-1"
        />
        <div className="flex items-center justify-between sm:justify-end gap-2">
          <ScopeSelector value={newHabitScope} onChange={setNewHabitScope} compact />
          <button type="submit" disabled={!newHabitText.trim()} className="btn-primary text-xs shrink-0">
            <Plus className="w-4 h-4" />
            Pridėti
          </button>
        </div>
      </form>

      <ul className="space-y-2.5">
        {visibleHabits.map((h) => {
          const targetL = h.waterTargetL ?? 2;
          const done = h.isWater ? waterLiters >= targetL : Boolean(habitsDoneMap[h.id]);
          return (
            <li key={h.id} className="p-4 rounded-2xl border flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (h.isWater) {
                      onUpdatePersonLog((prev) => ({
                        ...prev,
                        waterLiters: waterLiters >= targetL ? 0 : Math.min(targetL, Math.round((waterLiters + 0.25) * 100) / 100),
                      }));
                    } else {
                      onUpdatePersonLog((prev) => ({
                        ...prev,
                        habitsDone: { ...(prev.habitsDone ?? {}), [h.id]: !habitsDoneMap[h.id] },
                      }));
                    }
                  }}
                  className="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: done ? 'var(--rest)' : 'transparent',
                    borderColor: done ? 'var(--rest)' : 'var(--border-strong)',
                    color: done ? 'var(--accent-contrast)' : 'var(--text-muted)',
                  }}
                >
                  {done && <Check className="w-3.5 h-3.5" />}
                </button>
                <span className="text-sm font-medium truncate">
                  {h.title} {h.isWater && <strong style={{ color: 'var(--accent)' }}>· {waterLiters}L</strong>}
                </span>
                <ScopeBadge scope={h.scope} />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {h.isWater ? (
                  <span className="inline-flex items-center gap-1 text-xs" style={{ color: '#60a5fa' }}>
                    <Droplets className="w-4 h-4" />
                    Tikslas {targetL}L
                  </span>
                ) : h.streakDays ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: '#f59e0b' }}>
                    <Flame className="w-3.5 h-3.5" />
                    {h.streakDays} d.
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => onUpdateData((prev) => ({ ...prev, habits: (prev.habits ?? []).filter((x) => x.id !== h.id) }))}
                  className="p-1.5 rounded-lg cursor-pointer"
                  style={{ color: 'var(--danger)' }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
