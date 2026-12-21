import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Droplets,
  Edit3,
  Heart,
  Minus,
  Moon,
  Pill,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  AppData,
  PersonDayLog,
  PersonRole,
  SleepQuality,
  TrackerSettings,
  ViewMode,
  VisibilityScope,
} from '../types';
import {
  addDays,
  formatLithuanianDate,
  getDefault2027Today,
  isActual2027Now,
} from '../lib/dates2027';
import { calculateRhythmWindow, getDayRecord } from '../lib/rhythm';
import { createId } from '../lib/storage';
import { ScopeBadge, ScopeFilterTabs, ScopeSelector, useScopeLabels } from '../components/ScopeBadge';

const MOOD_LABELS = ['', 'Sunki', 'Prislopinta', 'Rami', 'Šviesi', 'Pakili'];
const ENERGY_LABELS = ['', 'Išsekusi', 'Žema', 'Vidutinė', 'Gera', 'Kupina'];
const SLEEP_QUALITY_OPTIONS: { id: SleepQuality; label: string }[] = [
  { id: 'gilus', label: 'Gilus' },
  { id: 'ramus', label: 'Ramus' },
  { id: 'neramus', label: 'Neramus' },
];

interface TodaySectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
}

function RhythmRing({ percentage, label, sublabel }: { percentage: number; label: string; sublabel: string }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  return (
    <div className="flex items-center gap-3.5">
      <div className="relative w-16 h-16 shrink-0">
        <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
          <circle cx="32" cy="32" r={radius} fill="none" stroke="var(--border-strong)" strokeWidth="5" />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 450ms ease', filter: 'drop-shadow(0 0 6px var(--accent-glow))' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums">
          {percentage}%
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs leading-snug mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {sublabel}
        </p>
      </div>
    </div>
  );
}

export function TodaySection({
  data,
  role,
  viewMode,
  onChangeViewMode,
  selectedDate,
  onChangeDate,
  onUpdateData,
}: TodaySectionProps) {
  const scopeLabels = useScopeLabels();
  const [focusInput, setFocusInput] = useState('');
  const [editingFocusId, setEditingFocusId] = useState<string | null>(null);
  const [editingFocusText, setEditingFocusText] = useState('');
  const [taskInput, setTaskInput] = useState('');
  const [taskScope, setTaskScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskText, setEditingTaskText] = useState('');
  const [trackerConfigOpen, setTrackerConfigOpen] = useState(false);
  const [newSupplement, setNewSupplement] = useState('');

  useEffect(() => {
    setTaskScope(viewMode === 'musu' ? 'bendras' : 'as');
  }, [viewMode]);

  const defaultToday = getDefault2027Today();
  const dayRecord = getDayRecord(data, selectedDate);
  const log = dayRecord.byPerson[role];
  const trackerSettings = data.trackerSettings[role];

  const rhythm7 = calculateRhythmWindow(data, selectedDate, 7, role);
  const rhythm30 = calculateRhythmWindow(data, selectedDate, 30, role);

  const visibleTasks = dayRecord.tasks.filter((t) => {
    if (viewMode === 'as') return t.scope === 'as' && t.owner === role;
    return (t.scope === 'as' && t.owner === role) || t.scope === 'bendras';
  });

  const updatePersonLog = (updater: (prev: PersonDayLog) => PersonDayLog) => {
    onUpdateData((prev) => {
      const currentRecord = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...currentRecord,
            byPerson: { ...currentRecord.byPerson, [role]: updater(currentRecord.byPerson[role]) },
          },
        },
      };
    });
  };

  const updateTrackerSettings = (updater: (prev: TrackerSettings) => TrackerSettings) => {
    onUpdateData((prev) => ({
      ...prev,
      trackerSettings: { ...prev.trackerSettings, [role]: updater(prev.trackerSettings[role]) },
    }));
  };

  const handleAddFocus = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = focusInput.trim();
    if (!trimmed || log.focuses.length >= 3) return;
    updatePersonLog((prev) => ({
      ...prev,
      focuses: [...prev.focuses, { id: createId('foc'), text: trimmed, done: false, owner: role }],
    }));
    setFocusInput('');
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = taskInput.trim();
    if (!trimmed) return;
    onUpdateData((prev) => {
      const currentRecord = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...currentRecord,
            tasks: [...currentRecord.tasks, { id: createId('tsk'), text: trimmed, done: false, scope: taskScope, owner: role }],
          },
        },
      };
    });
    if (taskScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setTaskInput('');
  };

  const handleToggleTask = (id: string) => {
    onUpdateData((prev) => {
      const currentRecord = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...currentRecord,
            tasks: currentRecord.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
          },
        },
      };
    });
  };

  const handleSaveTaskEdit = (id: string) => {
    const trimmed = editingTaskText.trim();
    if (!trimmed) return;
    onUpdateData((prev) => {
      const currentRecord = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...currentRecord,
            tasks: currentRecord.tasks.map((t) => (t.id === id ? { ...t, text: trimmed } : t)),
          },
        },
      };
    });
    setEditingTaskId(null);
  };

  const handleDeleteTask = (id: string) => {
    onUpdateData((prev) => {
      const currentRecord = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: { ...currentRecord, tasks: currentRecord.tasks.filter((t) => t.id !== id) },
        },
      };
    });
  };

  const handleAddSupplement = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSupplement.trim();
    if (!trimmed) return;
    if (!trackerSettings.supplementList.includes(trimmed)) {
      updateTrackerSettings((prev) => ({ ...prev, supplementList: [...prev.supplementList, trimmed] }));
    }
    setNewSupplement('');
  };

  const anyTrackerEnabled = trackerSettings.water || trackerSettings.sleep || trackerSettings.supplements;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p
            className="text-xs uppercase tracking-[0.2em] font-semibold"
            style={{ color: viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)' }}
          >
            Šiandiena · {viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}
          </p>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold mt-1">
            {formatLithuanianDate(selectedDate)}
          </h2>
          {!isActual2027Now() && selectedDate === defaultToday && (
            <p className="text-xs mt-1" style={{ color: 'var(--text-subtle)' }}>
              Peržiūrima 2027 m. pavyzdinė diena. Galite laisvai keisti bet kurią 2027 m. datą.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onChangeDate(addDays(selectedDate, -1))} className="btn-ghost !p-2.5" aria-label="Ankstesnė diena" disabled={selectedDate <= '2027-01-01'}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="date"
            min="2027-01-01"
            max="2027-12-31"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value >= '2027-01-01' && e.target.value <= '2027-12-31') onChangeDate(e.target.value);
            }}
            className="input-field !w-auto text-sm font-medium"
            aria-label="Pasirinkti 2027 metų datą"
          />
          <button type="button" onClick={() => onChangeDate(addDays(selectedDate, 1))} className="btn-ghost !p-2.5" aria-label="Kita diena" disabled={selectedDate >= '2027-12-31'}>
            <ChevronRight className="w-4 h-4" />
          </button>
          {selectedDate !== defaultToday && (
            <button type="button" onClick={() => onChangeDate(defaultToday)} className="btn-ghost text-xs">
              Grįžti į šiandieną
            </button>
          )}
        </div>
      </div>

      <section className="card p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 flex-1">
            <RhythmRing
              percentage={rhythm7.percentage}
              label="7 dienų ritmas"
              sublabel={rhythm7.isAllRest ? `Visos ${rhythm7.restDays} d. skirtos poilsiui` : `${rhythm7.activeDays} aktyvios · ${rhythm7.restDays} poilsio`}
            />
            <RhythmRing
              percentage={rhythm30.percentage}
              label="30 dienų ritmas"
              sublabel={rhythm30.isAllRest ? `Visos ${rhythm30.restDays} d. skirtos poilsiui` : `${rhythm30.activeDays} aktyvios · ${rhythm30.restDays} poilsio`}
            />
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l lg:pl-6" style={{ borderColor: 'var(--border)' }}>
            <button
              type="button"
              onClick={() => updatePersonLog((prev) => ({ ...prev, isRestDay: !prev.isRestDay }))}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl border text-sm font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: log.isRestDay ? 'var(--rest)' : 'var(--rest-soft)',
                borderColor: log.isRestDay ? 'var(--rest)' : 'var(--border-strong)',
                color: log.isRestDay ? '#0d1a16' : 'var(--rest)',
              }}
            >
              <Coffee className="w-4 h-4" />
              {log.isRestDay ? 'Poilsio diena įjungta' : 'Pažymėti kaip Poilsio dieną'}
            </button>
            <p className="text-[11px] lg:text-right max-w-xs" style={{ color: 'var(--text-subtle)' }}>
              Be serijų (streak) baudų: poilsio dienos saugo jūsų ritmą ir nemažina procento.
            </p>
          </div>
        </div>

        {log.isRestDay && (
          <div className="mt-4 p-3.5 rounded-2xl border flex items-center gap-3 text-sm animate-fade-in" style={{ backgroundColor: 'var(--rest-soft)', borderColor: 'var(--rest)' }}>
            <Sparkles className="w-4.5 h-4.5 shrink-0" style={{ color: 'var(--rest)' }} />
            <p>
              <strong>Šiandien – Poilsio diena.</strong> Nieko neprivalote spėti – leiskite sau atsikvėpti ir sukaupti jėgų kitiems žingsniams.
            </p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <section className="card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif-display text-2xl font-semibold">Dienos fokusai</h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Iki 3 svarbiausių dalykų šiandien – mažiau triukšmo, daugiau aiškumo.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0" style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border-strong)', color: 'var(--accent)' }}>
                {log.focuses.length} / 3
              </span>
            </div>

            {log.focuses.length === 0 ? (
              <div className="p-5 rounded-2xl border border-dashed text-center text-sm" style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}>
                Dar neįrašėte dienos fokusų. Pasirinkite 1–3 ramiai įveikiamus dalykus.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {log.focuses.map((focus, index) => (
                  <li key={focus.id} className="flex items-center gap-3 p-3.5 rounded-2xl border transition-colors" style={{ backgroundColor: focus.done ? 'var(--accent-soft)' : 'var(--surface-soft)', borderColor: focus.done ? 'var(--border-strong)' : 'var(--border)' }}>
                    <button
                      type="button"
                      onClick={() => updatePersonLog((prev) => ({ ...prev, focuses: prev.focuses.map((f) => (f.id === focus.id ? { ...f, done: !f.done } : f)) }))}
                      className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
                      style={{ backgroundColor: focus.done ? 'var(--accent)' : 'transparent', borderColor: focus.done ? 'var(--accent)' : 'var(--border-strong)', color: 'var(--accent-contrast)' }}
                    >
                      {focus.done ? <Check className="w-3.5 h-3.5" /> : <span className="text-[11px] font-semibold" style={{ color: 'var(--text-subtle)' }}>{index + 1}</span>}
                    </button>
                    {editingFocusId === focus.id ? (
                      <div className="flex-1 flex items-center gap-2">
                        <input
                          type="text"
                          value={editingFocusText}
                          onChange={(e) => setEditingFocusText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && editingFocusText.trim()) {
                              updatePersonLog((prev) => ({ ...prev, focuses: prev.focuses.map((f) => (f.id === focus.id ? { ...f, text: editingFocusText.trim() } : f)) }));
                              setEditingFocusId(null);
                            }
                            if (e.key === 'Escape') setEditingFocusId(null);
                          }}
                          className="input-field !py-1.5 text-sm"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editingFocusText.trim()) {
                              updatePersonLog((prev) => ({ ...prev, focuses: prev.focuses.map((f) => (f.id === focus.id ? { ...f, text: editingFocusText.trim() } : f)) }));
                            }
                            setEditingFocusId(null);
                          }}
                          className="btn-primary !py-1.5 !px-2.5 text-xs"
                        >
                          Išsaugoti
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className={`flex-1 text-sm font-medium ${focus.done ? 'line-through opacity-75' : ''}`}>{focus.text}</span>
                        <button type="button" onClick={() => { setEditingFocusId(focus.id); setEditingFocusText(focus.text); }} className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => updatePersonLog((prev) => ({ ...prev, focuses: prev.focuses.filter((f) => f.id !== focus.id) }))} className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer" style={{ color: 'var(--danger)' }}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {log.focuses.length < 3 ? (
              <form onSubmit={handleAddFocus} className="flex gap-2">
                <input type="text" value={focusInput} onChange={(e) => setFocusInput(e.target.value)} placeholder={`Pridėti ${log.focuses.length + 1}-ąjį dienos fokusą...`} className="input-field" />
                <button type="submit" disabled={!focusInput.trim()} className="btn-primary shrink-0">
                  <Plus className="w-4 h-4" />
                  Pridėti
                </button>
              </form>
            ) : (
              <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
                Pasiekti 3 fokusai – to visiškai pakanka ramiai ir prasmingai dienai.
              </p>
            )}
          </section>

          <section className="card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif-display text-2xl font-semibold">Užduotys</h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {viewMode === 'musu'
                    ? `Rodomos „${scopeLabels.as}“ ir papildomai „${scopeLabels.bendras}“ užduotys.`
                    : `Rodomos tik „${scopeLabels.as}“ užduotys.`}
                </p>
              </div>
              <ScopeFilterTabs value={viewMode} onChange={onChangeViewMode} />
            </div>

            <form onSubmit={handleAddTask} className="space-y-2.5">
              <input type="text" value={taskInput} onChange={(e) => setTaskInput(e.target.value)} placeholder="Nauja dienos užduotis..." className="input-field" />
              <div className="flex items-center justify-between gap-2">
                <ScopeSelector value={taskScope} onChange={setTaskScope} compact />
                <button type="submit" disabled={!taskInput.trim()} className="btn-primary shrink-0">
                  <Plus className="w-4 h-4" />
                  Pridėti
                </button>
              </div>
            </form>

            {visibleTasks.length === 0 ? (
              <div className="p-5 rounded-2xl border border-dashed text-center text-sm" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                Šiam filtrui užduočių kol kas nėra.
              </div>
            ) : (
              <ul className="space-y-2">
                {visibleTasks.map((task) => {
                  const isShared = task.scope === 'bendras';
                  return (
                    <li
                      key={task.id}
                      className="flex items-center gap-3 p-3 rounded-2xl border"
                      style={{
                        backgroundColor: 'var(--surface-soft)',
                        borderColor: 'var(--border)',
                        borderLeftWidth: '3px',
                        borderLeftColor: isShared ? 'var(--shared)' : 'var(--accent)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task.id)}
                        className="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: task.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'transparent',
                          borderColor: task.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'var(--border-strong)',
                          color: isShared ? 'var(--shared-contrast)' : 'var(--accent-contrast)',
                        }}
                      >
                        {task.done && <Check className="w-3.5 h-3.5" />}
                      </button>
                      {editingTaskId === task.id ? (
                        <div className="flex-1 flex items-center gap-2">
                          <input
                            type="text"
                            value={editingTaskText}
                            onChange={(e) => setEditingTaskText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveTaskEdit(task.id);
                              if (e.key === 'Escape') setEditingTaskId(null);
                            }}
                            className="input-field !py-1 text-sm"
                            autoFocus
                          />
                          <button type="button" onClick={() => handleSaveTaskEdit(task.id)} className="btn-primary !py-1 !px-2.5 text-xs">Išsaugoti</button>
                        </div>
                      ) : (
                        <>
                          <span className={`flex-1 text-sm ${task.done ? 'line-through opacity-65' : ''}`}>{task.text}</span>
                          <ScopeBadge scope={task.scope} />
                          <button type="button" onClick={() => { setEditingTaskId(task.id); setEditingTaskText(task.text); }} className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => handleDeleteTask(task.id)} className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer" style={{ color: 'var(--danger)' }}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="card p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="font-serif-display text-2xl font-semibold">Savijauta ir energija</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Švelnus stabtelėjimas įsivertinti, kaip šiandien jaučiatės (1–5).</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="inline-flex items-center gap-1.5"><Heart className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />Nuotaika</span>
                <span style={{ color: 'var(--accent)' }}>{log.mood ? `${log.mood} · ${MOOD_LABELS[log.mood]}` : 'Nepažymėta'}</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((val) => {
                  const active = log.mood === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updatePersonLog((prev) => ({ ...prev, mood: prev.mood === val ? null : val }))}
                      className="py-2.5 rounded-xl border text-center transition-all cursor-pointer"
                      style={{ backgroundColor: active ? 'var(--accent)' : 'var(--surface-soft)', borderColor: active ? 'var(--accent)' : 'var(--border)', color: active ? 'var(--accent-contrast)' : 'var(--text)' }}
                    >
                      <div className="text-sm font-bold leading-none">{val}</div>
                      <div className="text-[9.5px] tracking-tight mt-1 px-0.5 leading-tight" style={{ opacity: active ? 0.92 : 0.72 }}>{MOOD_LABELS[val]}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="inline-flex items-center gap-1.5"><Zap className="w-3.5 h-3.5" style={{ color: 'var(--rest)' }} />Energija</span>
                <span style={{ color: 'var(--rest)' }}>{log.energy ? `${log.energy} · ${ENERGY_LABELS[log.energy]}` : 'Nepažymėta'}</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((val) => {
                  const active = log.energy === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updatePersonLog((prev) => ({ ...prev, energy: prev.energy === val ? null : val }))}
                      className="py-2.5 rounded-xl border text-center transition-all cursor-pointer"
                      style={{ backgroundColor: active ? 'var(--rest)' : 'var(--surface-soft)', borderColor: active ? 'var(--rest)' : 'var(--border)', color: active ? '#0c1a16' : 'var(--text)' }}
                    >
                      <div className="text-sm font-bold leading-none">{val}</div>
                      <div className="text-[9.5px] tracking-tight mt-1 px-0.5 leading-tight" style={{ opacity: active ? 0.92 : 0.72 }}>{ENERGY_LABELS[val]}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium block" style={{ color: 'var(--text-muted)' }}>Trumpa dienos mintis arba pastebėjimas</label>
              <textarea rows={2} value={log.note} onChange={(e) => updatePersonLog((prev) => ({ ...prev, note: e.target.value }))} placeholder="Kas šiandien suteikė ramybės ar džiaugsmo?" className="input-field resize-none text-sm" />
            </div>
          </section>

          <section className="card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-serif-display text-2xl font-semibold">Švelnūs sekikliai</h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Įjunkite tik tuos, kurie padeda rūpintis savimi.</p>
              </div>
              <button type="button" onClick={() => setTrackerConfigOpen((o) => !o)} className="btn-ghost !py-1.5 !px-3 text-xs">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {trackerConfigOpen ? 'Baigti' : 'Konfigūruoti'}
              </button>
            </div>

            {trackerConfigOpen && (
              <div className="p-4 rounded-2xl border space-y-3 animate-fade-in" style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border-strong)' }}>
                <div className="flex flex-wrap gap-2">
                  {([
                    { key: 'water', label: 'Vanduo', icon: Droplets },
                    { key: 'sleep', label: 'Miegas', icon: Moon },
                    { key: 'supplements', label: 'Papildai', icon: Pill },
                  ] as const).map(({ key, label, icon: Icon }) => {
                    const enabled = trackerSettings[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => updateTrackerSettings((prev) => ({ ...prev, [key]: !prev[key] }))}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer"
                        style={{ backgroundColor: enabled ? 'var(--accent)' : 'var(--surface)', borderColor: enabled ? 'var(--accent)' : 'var(--border)', color: enabled ? 'var(--accent-contrast)' : 'var(--text-muted)' }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {label} {enabled ? '· Įjungta' : '· Išjungta'}
                      </button>
                    );
                  })}
                </div>
                {trackerSettings.supplements && (
                  <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex flex-wrap gap-1.5">
                      {trackerSettings.supplementList.map((supp) => (
                        <span key={supp} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border" style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}>
                          {supp}
                          <button type="button" onClick={() => updateTrackerSettings((prev) => ({ ...prev, supplementList: prev.supplementList.filter((s) => s !== supp) }))} className="cursor-pointer opacity-70 hover:opacity-100"><X className="w-3 h-3" /></button>
                        </span>
                      ))}
                    </div>
                    <form onSubmit={handleAddSupplement} className="flex gap-2">
                      <input type="text" value={newSupplement} onChange={(e) => setNewSupplement(e.target.value)} placeholder="Pvz., Geležis, Cinkas..." className="input-field !py-1.5 text-xs" />
                      <button type="submit" className="btn-primary !py-1.5 !px-3 text-xs shrink-0">Pridėti</button>
                    </form>
                  </div>
                )}
              </div>
            )}

            {!anyTrackerEnabled ? (
              <div className="p-4 rounded-2xl border border-dashed text-center text-xs" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                Visi sekikliai išjungti. Spauskite „Konfigūruoti“, kad juos įjungtumėte.
              </div>
            ) : (
              <div className="space-y-3.5">
                {trackerSettings.water && (
                  <div className="card-soft p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold"><Droplets className="w-4 h-4" style={{ color: 'var(--shared)' }} />Vanduo</span>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => updatePersonLog((prev) => ({ ...prev, trackers: { ...prev.trackers, waterGlasses: Math.max(0, prev.trackers.waterGlasses - 1) } }))} className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}><Minus className="w-3.5 h-3.5" /></button>
                        <span className="text-xs font-semibold min-w-16 text-center">{log.trackers.waterGlasses} / {trackerSettings.waterGoal} stikl.</span>
                        <button type="button" onClick={() => updatePersonLog((prev) => ({ ...prev, trackers: { ...prev.trackers, waterGlasses: Math.min(16, prev.trackers.waterGlasses + 1) } }))} className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                  </div>
                )}
                {trackerSettings.sleep && (
                  <div className="card-soft p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold"><Moon className="w-4 h-4" style={{ color: 'var(--accent)' }} />Miegas</span>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => updatePersonLog((prev) => ({ ...prev, trackers: { ...prev.trackers, sleepHours: Math.max(0, Number(((prev.trackers.sleepHours ?? 7.5) - 0.5).toFixed(1))) } }))} className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}><Minus className="w-3.5 h-3.5" /></button>
                        <span className="text-xs font-semibold min-w-14 text-center">{log.trackers.sleepHours !== null ? `${log.trackers.sleepHours} val.` : '— val.'}</span>
                        <button type="button" onClick={() => updatePersonLog((prev) => ({ ...prev, trackers: { ...prev.trackers, sleepHours: Math.min(14, Number(((prev.trackers.sleepHours ?? 7) + 0.5).toFixed(1))) } }))} className="w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {SLEEP_QUALITY_OPTIONS.map((opt) => {
                        const active = log.trackers.sleepQuality === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updatePersonLog((prev) => ({ ...prev, trackers: { ...prev.trackers, sleepHours: prev.trackers.sleepHours ?? 7.5, sleepQuality: active ? null : opt.id } }))}
                            className="flex-1 py-1.5 px-2 rounded-xl border text-xs font-medium cursor-pointer"
                            style={{ backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface)', borderColor: active ? 'var(--accent)' : 'var(--border)', color: active ? 'var(--accent)' : 'var(--text-muted)' }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {trackerSettings.supplements && (
                  <div className="card-soft p-4 space-y-2.5">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold"><Pill className="w-4 h-4" style={{ color: 'var(--rest)' }} />Papildai</span>
                    <div className="flex flex-wrap gap-2">
                      {trackerSettings.supplementList.map((supp) => {
                        const taken = Boolean(log.trackers.supplementsTaken[supp]);
                        return (
                          <button
                            key={supp}
                            type="button"
                            onClick={() => updatePersonLog((prev) => ({ ...prev, trackers: { ...prev.trackers, supplementsTaken: { ...prev.trackers.supplementsTaken, [supp]: !taken } } }))}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer"
                            style={{ backgroundColor: taken ? 'var(--rest-soft)' : 'var(--surface)', borderColor: taken ? 'var(--rest)' : 'var(--border)', color: taken ? 'var(--rest)' : 'var(--text)' }}
                          >
                            <span className="w-4 h-4 rounded-full border flex items-center justify-center" style={{ backgroundColor: taken ? 'var(--rest)' : 'transparent', borderColor: taken ? 'var(--rest)' : 'var(--border-strong)', color: '#0c1a16' }}>
                              {taken && <Check className="w-2.5 h-2.5" />}
                            </span>
                            {supp}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
