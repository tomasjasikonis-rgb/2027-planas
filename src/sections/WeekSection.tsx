import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, CalendarCheck2, CalendarPlus, Check, ChevronLeft, ChevronRight, Clock, Coffee, Edit3, Plus, Trash2, X } from 'lucide-react';
import { AppData, DailyTask, PersonRole, TimeSlotId, ViewMode, VisibilityScope, WeeklyItem } from '../types';
import { getDefault2027Today, getWeekByKey, getWeekKeyForDate, WEEKDAYS_FULL_LT, WEEKDAYS_SHORT_LT, WEEKS_2027 } from '../lib/dates2027';
import { getDayRecord } from '../lib/rhythm';
import { createId } from '../lib/storage';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { ScopeBadge, ScopeFilterTabs, ScopeSelector, useScopeLabels } from '../components/ScopeBadge';

interface WeekSectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  selectedWeekKey: string;
  onChangeWeekKey: (weekKey: string) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onOpenDateInToday: (dateKey: string) => void;
}

export function WeekSection({ data, role, viewMode, onChangeViewMode, selectedWeekKey, onChangeWeekKey, onUpdateData, onOpenDateInToday }: WeekSectionProps) {
  const scopeLabels = useScopeLabels();
  const [addingDayIndex, setAddingDayIndex] = useState<number | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newTimeHint, setNewTimeHint] = useState('');
  const [newScope, setNewScope] = useState<VisibilityScope>('as');
  const [editingItem, setEditingItem] = useState<WeeklyItem | null>(null);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next');

  useMobileBackClose(Boolean(editingItem) || addingDayIndex !== null, () => {
    if (editingItem) setEditingItem(null);
    else if (addingDayIndex !== null) {
      setAddingDayIndex(null);
      setNewTitle('');
      setNewTimeHint('');
    }
  });

  useEffect(() => {
    if (!editingItem && addingDayIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (editingItem) {
        setEditingItem(null);
      } else if (addingDayIndex !== null) {
        setAddingDayIndex(null);
        setNewTitle('');
        setNewTimeHint('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingItem, addingDayIndex]);

  const currentWeek = getWeekByKey(selectedWeekKey);
  const weekIdx = WEEKS_2027.findIndex((w) => w.weekKey === currentWeek.weekKey);
  const defaultWeekKey = getWeekKeyForDate(getDefault2027Today());

  const weekItems = data.weeklyItems.filter((item) => {
    if (item.weekKey !== currentWeek.weekKey) return false;
    if (viewMode === 'as') return item.scope === 'as' && item.owner === role;
    return (item.scope === 'as' && item.owner === role) || item.scope === 'bendras';
  });

  const completedCount = weekItems.filter((i) => i.done).length;

  const inferSlotFromTime = (timeHint?: string): TimeSlotId => {
    const match = (timeHint ?? '').match(/(\d{1,2})/);
    if (!match) return 'diena';
    const hour = Number(match[1]);
    if (hour < 12) return 'rytas';
    if (hour >= 18) return 'vakaras';
    return 'diena';
  };

  const isItemInDay = (item: WeeklyItem, dateKey: string): boolean => {
    const tasks = data.days[dateKey]?.tasks ?? [];
    return tasks.some((t) => t.sourceWeeklyId === item.id || t.text.trim().toLowerCase() === item.title.trim().toLowerCase());
  };

  const handleSendToDay = (item: WeeklyItem, dateKey: string) => {
    if (isItemInDay(item, dateKey)) {
      onOpenDateInToday(dateKey);
      return;
    }
    const newTask: DailyTask = {
      id: createId('tsk'),
      text: item.title,
      done: item.done,
      scope: item.scope,
      owner: item.owner,
      timeSlot: inferSlotFromTime(item.timeHint),
      reminderTime: /^\d{2}:\d{2}$/.test(item.timeHint.trim()) ? item.timeHint.trim() : undefined,
      priority: 'normal',
      sourceWeeklyId: item.id,
    };
    onUpdateData((prev) => {
      const rec = getDayRecord(prev, dateKey);
      return {
        ...prev,
        days: { ...prev.days, [dateKey]: { ...rec, tasks: [...rec.tasks, newTask] } },
      };
    });
  };

  const handleOpenAdd = (dayIndex: number) => {
    setAddingDayIndex(dayIndex);
    setNewTitle('');
    setNewTimeHint('');
    setNewScope(viewMode === 'musu' ? 'bendras' : 'as');
  };

  const handleAddItem = (e: React.FormEvent, dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onUpdateData((prev) => ({
      ...prev,
      weeklyItems: [...prev.weeklyItems, { id: createId('wk'), weekKey: currentWeek.weekKey, dayIndex, title: trimmed, timeHint: newTimeHint.trim(), done: false, scope: newScope, owner: role }],
    }));
    if (newScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setNewTitle('');
    setNewTimeHint('');
    setAddingDayIndex(null);
  };

  const handleToggleItem = (id: string) => {
    onUpdateData((prev) => ({ ...prev, weeklyItems: prev.weeklyItems.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) }));
  };

  const handleDeleteItem = (id: string) => {
    onUpdateData((prev) => ({ ...prev, weeklyItems: prev.weeklyItems.filter((i) => i.id !== id) }));
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editingItem.title.trim()) return;
    onUpdateData((prev) => ({
      ...prev,
      weeklyItems: prev.weeklyItems.map((i) => (i.id === editingItem.id ? { ...editingItem, title: editingItem.title.trim(), timeHint: editingItem.timeHint.trim() } : i)),
    }));
    setEditingItem(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] font-semibold" style={{ color: viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)' }}>
            Savaitės planas · {viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}
          </p>
          <h2 className="font-sans text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] mt-1">
            {currentWeek.weekNumber}-oji savaitė ({currentWeek.rangeLabel})
          </h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Pr–Sk tinklelis lanksčiam savaitės dėliojimui · Atlikta {completedCount} iš {weekItems.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ScopeFilterTabs value={viewMode} onChange={onChangeViewMode} />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (weekIdx > 0) {
                  setFlipDirection('prev');
                  onChangeWeekKey(WEEKS_2027[weekIdx - 1].weekKey);
                }
              }}
              disabled={weekIdx <= 0}
              className="btn-ghost !p-2.5"
              aria-label="Ankstesnė savaitė"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setFlipDirection(defaultWeekKey >= currentWeek.weekKey ? 'next' : 'prev');
                onChangeWeekKey(defaultWeekKey);
              }}
              className="btn-ghost text-xs"
            >
              Ši savaitė
            </button>
            <button
              type="button"
              onClick={() => {
                if (weekIdx < WEEKS_2027.length - 1) {
                  setFlipDirection('next');
                  onChangeWeekKey(WEEKS_2027[weekIdx + 1].weekKey);
                }
              }}
              disabled={weekIdx >= WEEKS_2027.length - 1}
              className="btn-ghost !p-2.5"
              aria-label="Kita savaitė"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        key={currentWeek.weekKey}
        className={`grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3 ${
          flipDirection === 'next' ? 'animate-page-next' : 'animate-page-prev'
        }`}
      >
        {currentWeek.days.map((day) => {
          const dayItems = weekItems.filter((item) => item.dayIndex === day.dayIndex).sort((a, b) => (a.timeHint || '99:99').localeCompare(b.timeHint || '99:99'));
          const isRest = Boolean(data.days[day.dateKey]?.byPerson[role]?.isRestDay);
          const isToday = day.dateKey === getDefault2027Today();
          const isWeekend = day.dayIndex >= 5;

          return (
            <section
              key={day.dateKey}
              className="card p-3.5 flex flex-col justify-between gap-3 min-h-[240px]"
              style={{
                borderColor: isToday ? 'var(--accent)' : isRest ? 'var(--rest)' : 'var(--border)',
                backgroundColor: isWeekend ? 'color-mix(in srgb, var(--surface) 82%, var(--weekend-bg))' : 'var(--surface)',
              }}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b" style={{ borderColor: 'var(--border)' }}>
                  <button
                    type="button"
                    onClick={() => onOpenDateInToday(day.dateKey)}
                    className="text-left group/day cursor-pointer"
                    title="Atverti šią dieną „Šiandiena“ skiltyje"
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: isToday ? 'var(--accent)' : 'var(--text-muted)' }}>
                        {WEEKDAYS_SHORT_LT[day.dayIndex]}
                      </span>
                      <span className="xl:hidden text-xs font-medium" style={{ color: 'var(--text-subtle)' }}>· {WEEKDAYS_FULL_LT[day.dayIndex]}</span>
                      <ArrowUpRight className="w-3 h-3 opacity-0 group-hover/day:opacity-80 transition-opacity" style={{ color: 'var(--accent)' }} />
                    </div>
                    <p className="text-sm font-semibold mt-0.5 group-hover/day:underline">{day.labelShort}</p>
                  </button>
                  <div className="flex items-center gap-1">
                    {isRest && <span className="p-1 rounded-lg" style={{ backgroundColor: 'var(--rest-soft)', color: 'var(--rest)' }}><Coffee className="w-3.5 h-3.5" /></span>}
                    <button
                      type="button"
                      onClick={() => (addingDayIndex === day.dayIndex ? setAddingDayIndex(null) : handleOpenAdd(day.dayIndex))}
                      className="p-1.5 rounded-lg border cursor-pointer"
                      style={{ backgroundColor: addingDayIndex === day.dayIndex ? 'var(--accent)' : 'var(--surface-soft)', borderColor: 'var(--border)', color: addingDayIndex === day.dayIndex ? 'var(--accent-contrast)' : 'var(--text)' }}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {addingDayIndex === day.dayIndex && (
                  <form onSubmit={(e) => handleAddItem(e, day.dayIndex)} className="p-2.5 rounded-xl border space-y-2 animate-fade-in" style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border-strong)' }}>
                    <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Ką planuojate?" className="input-field !py-1.5 !px-2.5 text-xs" autoFocus />
                    <input type="text" value={newTimeHint} onChange={(e) => setNewTimeHint(e.target.value)} placeholder="Laikas (pvz. 10:00)" className="input-field !py-1.5 !px-2.5 text-xs" />
                    <div className="flex items-center justify-between gap-1.5 flex-wrap">
                      <ScopeSelector value={newScope} onChange={setNewScope} compact />
                      <button type="submit" disabled={!newTitle.trim()} className="btn-primary !py-1 !px-2.5 text-xs">Pridėti</button>
                    </div>
                  </form>
                )}

                {dayItems.length === 0 ? (
                  <p className="text-xs italic py-2" style={{ color: 'var(--text-subtle)' }}>Laisva diena be įrašų</p>
                ) : (
                  <ul className="space-y-2">
                    {dayItems.map((item) => {
                      const isShared = item.scope === 'bendras';
                      return (
                        <li
                          key={item.id}
                          className="p-2.5 rounded-xl border space-y-1.5"
                          style={{
                            backgroundColor: item.done ? 'var(--surface-soft)' : 'var(--bg-elevated)',
                            borderColor: 'var(--border)',
                            borderLeftWidth: '3px',
                            borderLeftColor: isShared ? 'var(--shared)' : 'var(--accent)',
                          }}
                        >
                          <div className="flex items-start gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleItem(item.id)}
                              className="w-4 h-4 mt-0.5 rounded border flex items-center justify-center shrink-0 cursor-pointer"
                              style={{
                                backgroundColor: item.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'transparent',
                                borderColor: item.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'var(--border-strong)',
                                color: isShared ? 'var(--shared-contrast)' : 'var(--accent-contrast)',
                              }}
                            >
                              {item.done && <Check className="w-2.5 h-2.5" />}
                            </button>
                            <p className={`text-xs font-medium leading-snug flex-1 break-words ${item.done ? 'line-through opacity-60' : ''}`}>{item.title}</p>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5">
                            <div className="flex items-center gap-1 flex-wrap min-w-0">
                              {item.timeHint && <span className="inline-flex items-center gap-0.5 text-[10px]" style={{ color: 'var(--text-muted)' }}><Clock className="w-2.5 h-2.5 shrink-0" />{item.timeHint}</span>}
                              <ScopeBadge scope={item.scope} />
                            </div>
                            <div className="flex items-center gap-0.5 ml-auto shrink-0">
                              {(() => {
                                const linked = isItemInDay(item, day.dateKey);
                                return (
                                  <button
                                    type="button"
                                    onClick={() => handleSendToDay(item, day.dateKey)}
                                    className="inline-flex items-center gap-1 p-1 rounded-md text-[10px] font-semibold cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
                                    style={{
                                      color: linked ? 'var(--rest)' : 'var(--accent)',
                                      backgroundColor: linked ? 'var(--rest-soft)' : 'transparent',
                                    }}
                                    title={linked ? 'Jau įtraukta į šios dienos planą · Atverti dieną' : 'Įtraukti į šios dienos „Šiandiena“ planą'}
                                  >
                                    {linked ? <CalendarCheck2 className="w-3 h-3" /> : <CalendarPlus className="w-3 h-3" />}
                                  </button>
                                );
                              })()}
                              <button type="button" onClick={() => setEditingItem({ ...item })} className="p-1 rounded opacity-70 hover:opacity-100 cursor-pointer" style={{ color: 'var(--text-muted)' }} title="Redaguoti"><Edit3 className="w-3 h-3" /></button>
                              <button type="button" onClick={() => handleDeleteItem(item.id)} className="p-1 rounded opacity-70 hover:opacity-100 cursor-pointer" style={{ color: 'var(--danger)' }} title="Ištrinti"><Trash2 className="w-3 h-3" /></button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {editingItem &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
            style={{ backgroundColor: 'rgba(5, 7, 12, 0.78)', backdropFilter: 'blur(8px)' }}
            onClick={() => setEditingItem(null)}
          >
            <form onSubmit={handleSaveEdit} onClick={(e) => e.stopPropagation()} className="card w-full max-w-md p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-display text-2xl font-semibold">Redaguoti savaitės įrašą</h3>
                <button type="button" onClick={() => setEditingItem(null)} className="p-1.5 rounded-lg cursor-pointer" style={{ color: 'var(--text-muted)' }} aria-label="Uždaryti">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3">
                <input type="text" value={editingItem.title} onChange={(e) => setEditingItem({ ...editingItem, title: e.target.value })} className="input-field" required />
                <div className="grid grid-cols-2 gap-3">
                  <select value={editingItem.dayIndex} onChange={(e) => setEditingItem({ ...editingItem, dayIndex: Number(e.target.value) as 0 | 1 | 2 | 3 | 4 | 5 | 6 })} className="input-field">
                    {WEEKDAYS_FULL_LT.map((name, idx) => (
                      <option key={name} value={idx}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <input type="text" value={editingItem.timeHint} onChange={(e) => setEditingItem({ ...editingItem, timeHint: e.target.value })} placeholder="Laikas" className="input-field" />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Matomumas:
                  </span>
                  <ScopeSelector value={editingItem.scope} onChange={(scope) => setEditingItem({ ...editingItem, scope })} compact />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setEditingItem(null)} className="btn-ghost text-xs">
                  Atšaukti
                </button>
                <button type="submit" className="btn-primary text-xs">
                  Išsaugoti
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
