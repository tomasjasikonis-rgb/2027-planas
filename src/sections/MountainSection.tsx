import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Coffee,
  Edit3,
  Flag,
  Grid3X3,
  MapPin,
  PartyPopper,
  Plus,
  Rows3,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { AppData, MountainPlan, PersonRole, QuarterCamp, ViewMode, VisibilityScope, YearSpanEvent, YearSpanKind } from '../types';
import {
  addDays,
  formatLithuanianDate,
  formatShortLithuanianDate,
  getAll2027Dates,
  getDefault2027Today,
  getDaysInMonth,
  getMondayWeekdayIndex,
  getQuarterFromDate,
  MAX_DATE_KEY,
  MIN_DATE_KEY,
  MONTHS_SHORT_LT,
  parseDateKey,
  toDateKey,
  YEAR,
} from '../lib/dates2027';
import { isDayActiveForPerson } from '../lib/rhythm';
import { createId } from '../lib/storage';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { TopographicMountain } from '../components/TopographicMountain';
import { ScopeBadge, ScopeSelector, useScopeLabels } from '../components/ScopeBadge';

interface MountainSectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onOpenDateInToday: (dateKey: string) => void;
}

type GridFilter = 'visos' | 'aktyvios' | 'poilsis' | 'nuotaika' | 'energija' | 'fokusai';

interface DragEventState {
  eventId: string;
  mode: 'move' | 'resize-start' | 'resize-end';
  startClientX: number;
  dayWidth: number;
  origStart: string;
  origEnd: string;
  previewStart: string;
  previewEnd: string;
  moved: boolean;
}

const SPAN_KIND_META: Record<YearSpanKind, { label: string; icon: typeof MapPin; bg: string; border: string; text: string }> = {
  kelione: { label: 'Kelionė', icon: MapPin, bg: 'color-mix(in srgb, var(--accent) 24%, var(--surface))', border: 'var(--accent)', text: 'var(--text)' },
  projektas: { label: 'Projektas', icon: Flag, bg: 'var(--surface-hover)', border: 'var(--border-strong)', text: 'var(--text)' },
  poilsis: { label: 'Poilsis', icon: Coffee, bg: 'color-mix(in srgb, var(--rest) 20%, var(--surface))', border: 'var(--rest)', text: 'var(--text)' },
  ivykis: { label: 'Įvykis', icon: CalendarDays, bg: 'color-mix(in srgb, var(--shared) 22%, var(--surface))', border: 'var(--shared)', text: 'var(--text)' },
  svente: { label: 'Šventė', icon: PartyPopper, bg: 'color-mix(in srgb, var(--accent) 22%, var(--surface))', border: 'var(--accent)', text: 'var(--accent)' },
};

function getCampProgress(camp: QuarterCamp): number {
  if (camp.milestones.length === 0) return 0;
  return Math.round((camp.milestones.filter((m) => m.done).length / camp.milestones.length) * 100);
}

function getMountainStats(plan: MountainPlan) {
  const all = plan.camps.flatMap((c) => c.milestones);
  const done = all.filter((m) => m.done).length;
  return { done, total: all.length, pct: all.length === 0 ? 0 : Math.round((done / all.length) * 100) };
}

function layoutMonthSegments(events: YearSpanEvent[], month: number) {
  const dim = getDaysInMonth(month);
  const mStart = toDateKey(YEAR, month, 1);
  const mEnd = toDateKey(YEAR, month, dim);
  const overlapping = events
    .filter((ev) => ev.startDate <= mEnd && ev.endDate >= mStart)
    .map((ev) => ({
      event: ev,
      startDay: parseDateKey(ev.startDate < mStart ? mStart : ev.startDate).day,
      endDay: parseDateKey(ev.endDate > mEnd ? mEnd : ev.endDate).day,
      startsBeforeMonth: ev.startDate < mStart,
      endsAfterMonth: ev.endDate > mEnd,
    }))
    .sort((a, b) => a.startDay - b.startDay || b.endDay - a.endDay);

  const lanesEnd: number[] = [];
  return overlapping.map((seg) => {
    let lane = lanesEnd.findIndex((endDay) => endDay < seg.startDay);
    if (lane === -1) {
      lane = lanesEnd.length;
      lanesEnd.push(seg.endDay);
    } else {
      lanesEnd[lane] = seg.endDay;
    }
    return { ...seg, lane };
  });
}

export function MountainSection({ data, role, viewMode, onChangeViewMode, onUpdateData, onOpenDateInToday }: MountainSectionProps) {
  const scopeLabels = useScopeLabels();
  const goalMode: 'asmeninis' | 'bendras' = viewMode === 'musu' ? 'bendras' : 'asmeninis';
  const [selectedQuarter, setSelectedQuarter] = useState<1 | 2 | 3 | 4>(1);
  const [editingSummit, setEditingSummit] = useState(false);
  const [summitTitleDraft, setSummitTitleDraft] = useState('');
  const [summitNoteDraft, setSummitNoteDraft] = useState('');
  const [newMilestoneText, setNewMilestoneText] = useState('');

  const [matrixView, setMatrixView] = useState<'juosta' | 'tinklelis'>('juosta');
  const [gridFilter, setGridFilter] = useState<GridFilter>('visos');
  const [quarterFilter, setQuarterFilter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [kindFilter, setKindFilter] = useState<YearSpanKind | 'visi'>('visi');
  const [selectedGridDate, setSelectedGridDate] = useState<string>(() => getDefault2027Today());
  const [dragEvent, setDragEvent] = useState<DragEventState | null>(null);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evStart, setEvStart] = useState('2027-04-15');
  const [evEnd, setEvEnd] = useState('2027-04-19');
  const [evKind, setEvKind] = useState<YearSpanKind>('kelione');
  const [evScope, setEvScope] = useState<VisibilityScope>('bendras');

  useMobileBackClose(eventModalOpen || editingSummit, () => {
    if (eventModalOpen) setEventModalOpen(false);
    else if (editingSummit) setEditingSummit(false);
  });

  useEffect(() => {
    if (!eventModalOpen && !editingSummit) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (eventModalOpen) setEventModalOpen(false);
      else if (editingSummit) setEditingSummit(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [eventModalOpen, editingSummit]);

  const activeMountain = goalMode === 'bendras' ? data.mountain.shared : data.mountain.personalByPerson[role];
  const mountainStats = getMountainStats(activeMountain);
  const activeCamp = activeMountain.camps[selectedQuarter - 1];
  const accentVar = goalMode === 'bendras' ? 'var(--shared)' : 'var(--accent)';

  const updateActiveMountain = (updater: (prev: MountainPlan) => MountainPlan) => {
    onUpdateData((prev) =>
      goalMode === 'bendras'
        ? { ...prev, mountain: { ...prev.mountain, shared: updater(prev.mountain.shared) } }
        : { ...prev, mountain: { ...prev.mountain, personalByPerson: { ...prev.mountain.personalByPerson, [role]: updater(prev.mountain.personalByPerson[role]) } } }
    );
  };

  const updateActiveCamp = (updater: (camp: QuarterCamp) => QuarterCamp) => {
    updateActiveMountain((prev) => ({
      ...prev,
      camps: prev.camps.map((c) => (c.quarter === selectedQuarter ? updater(c) : c)) as [QuarterCamp, QuarterCamp, QuarterCamp, QuarterCamp],
    }));
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneText.trim()) return;
    updateActiveCamp((camp) => ({ ...camp, milestones: [...camp.milestones, { id: createId('ms'), text: newMilestoneText.trim(), done: false }] }));
    setNewMilestoneText('');
  };

  const openNewEventModal = (presetDate?: string) => {
    setEditingEventId(null);
    setEvTitle('');
    setEvStart(presetDate ?? selectedGridDate);
    setEvEnd(presetDate ?? selectedGridDate);
    setEvKind('kelione');
    setEvScope(viewMode === 'musu' ? 'bendras' : 'as');
    setEventModalOpen(true);
  };

  const openEditEventModal = (ev: YearSpanEvent) => {
    setEditingEventId(ev.id);
    setEvTitle(ev.title);
    setEvStart(ev.startDate);
    setEvEnd(ev.endDate);
    setEvKind(ev.kind);
    setEvScope(ev.scope);
    setEventModalOpen(true);
  };

  const handleSaveYearEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    const safeStart = evStart <= evEnd ? evStart : evEnd;
    const safeEnd = evEnd >= evStart ? evEnd : evStart;
    if (editingEventId) {
      onUpdateData((prev) => ({
        ...prev,
        yearEvents: prev.yearEvents.map((ev) =>
          ev.id === editingEventId ? { ...ev, title: evTitle.trim(), startDate: safeStart, endDate: safeEnd, kind: evKind, scope: evScope } : ev
        ),
      }));
    } else {
      onUpdateData((prev) => ({
        ...prev,
        yearEvents: [...prev.yearEvents, { id: createId('ye'), title: evTitle.trim(), startDate: safeStart, endDate: safeEnd, kind: evKind, scope: evScope, owner: role }],
      }));
    }
    if (evScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setEventModalOpen(false);
  };

  // Tiesioginis 365 d. įvykių juostų tempimas ir kraštų keitimas pele/pirštu
  const startEventDrag = (e: React.PointerEvent<HTMLElement>, ev: YearSpanEvent, mode: DragEventState['mode']) => {
    e.stopPropagation();
    const gridEl = e.currentTarget.closest('[data-month-grid]') as HTMLElement | null;
    if (!gridEl) return;
    const gridWidth = gridEl.getBoundingClientRect().width;
    if (gridWidth <= 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setDragEvent({
      eventId: ev.id,
      mode,
      startClientX: e.clientX,
      dayWidth: gridWidth / 31,
      origStart: ev.startDate,
      origEnd: ev.endDate,
      previewStart: ev.startDate,
      previewEnd: ev.endDate,
      moved: false,
    });
  };

  const moveEventDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragEvent) return;
    const dx = e.clientX - dragEvent.startClientX;
    const deltaDays = Math.round(dx / dragEvent.dayWidth);
    const hasMoved = dragEvent.moved || Math.abs(dx) > 5;

    let nextStart = dragEvent.origStart;
    let nextEnd = dragEvent.origEnd;

    if (dragEvent.mode === 'move') {
      if (deltaDays !== 0) {
        const candidateStart = addDays(dragEvent.origStart, deltaDays);
        const candidateEnd = addDays(dragEvent.origEnd, deltaDays);
        if (candidateStart <= candidateEnd) {
          nextStart = candidateStart;
          nextEnd = candidateEnd;
        }
      }
    } else if (dragEvent.mode === 'resize-start') {
      const candidate = addDays(dragEvent.origStart, deltaDays);
      nextStart = candidate <= dragEvent.origEnd ? candidate : dragEvent.origEnd;
    } else if (dragEvent.mode === 'resize-end') {
      const candidate = addDays(dragEvent.origEnd, deltaDays);
      nextEnd = candidate >= dragEvent.origStart ? candidate : dragEvent.origStart;
    }

    setDragEvent((prev) =>
      prev ? { ...prev, previewStart: nextStart, previewEnd: nextEnd, moved: hasMoved } : null
    );
  };

  const endEventDrag = (e: React.PointerEvent<HTMLElement>, ev: YearSpanEvent) => {
    if (!dragEvent) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    const { eventId, previewStart, previewEnd, origStart, origEnd, moved } = dragEvent;
    setDragEvent(null);

    if (!moved) {
      openEditEventModal(ev);
      return;
    }
    if (previewStart !== origStart || previewEnd !== origEnd) {
      onUpdateData((prev) => ({
        ...prev,
        yearEvents: prev.yearEvents.map((item) =>
          item.id === eventId ? { ...item, startDate: previewStart, endDate: previewEnd } : item
        ),
      }));
    }
  };

  const all2027Dates = useMemo(() => getAll2027Dates(), []);
  const settings = data.trackerSettings[role];

  // Rodomi įvykiai su tiesiogine tempimo peržiūra („Aš“ = tik mano, „Mūsų“ = mano + mūsų)
  const visibleYearEvents = useMemo(() => {
    return (data.yearEvents ?? [])
      .filter((ev) => {
        const allowed = viewMode === 'as' ? ev.scope === 'as' && ev.owner === role : (ev.scope === 'as' && ev.owner === role) || ev.scope === 'bendras';
        return allowed && (kindFilter === 'visi' || ev.kind === kindFilter);
      })
      .map((ev) =>
        dragEvent && dragEvent.eventId === ev.id
          ? { ...ev, startDate: dragEvent.previewStart, endDate: dragEvent.previewEnd }
          : ev
      );
  }, [data.yearEvents, dragEvent, kindFilter, role, viewMode]);

  const yearStats = useMemo(() => {
    let activeCount = 0;
    let restCount = 0;
    let highMoodCount = 0;
    for (const dk of all2027Dates) {
      const rec = data.days[dk];
      const log = rec?.byPerson[role];
      if (!log) continue;
      if (log.isRestDay) restCount++;
      else if (isDayActiveForPerson(rec, role, settings)) activeCount++;
      if (log.mood !== null && log.mood >= 4) highMoodCount++;
    }
    return { activeCount, restCount, highMoodCount };
  }, [all2027Dates, data.days, role, settings]);

  const monthSummaries = useMemo(() => {
    const out: Record<number, { active: number; rest: number; pct: number | null }> = {};
    for (let m = 1; m <= 12; m++) {
      let active = 0;
      let rest = 0;
      let logged = 0;
      for (let d = 1; d <= getDaysInMonth(m); d++) {
        const rec = data.days[toDateKey(YEAR, m, d)];
        const log = rec?.byPerson[role];
        if (!log) continue;
        logged++;
        if (log.isRestDay) rest++;
        else if (isDayActiveForPerson(rec, role, settings)) active++;
      }
      const denom = logged - rest;
      out[m] = { active, rest, pct: logged === 0 ? null : denom <= 0 ? 100 : Math.round((active / denom) * 100) };
    }
    return out;
  }, [data.days, role, settings]);

  const visibleMonths = Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => quarterFilter === 0 || Math.ceil(m / 3) === quarterFilter);
  const selectedDayLog = data.days[selectedGridDate]?.byPerson[role];

  return (
    <div className="space-y-7">
      <section className="card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5 lg:border-r" style={{ borderColor: 'var(--border)' }}>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] uppercase tracking-[0.22em] font-semibold" style={{ color: 'var(--text-subtle)' }}>
                  Gyvenimo planuotuvas
                </span>
                <div className="inline-flex rounded-lg p-0.5 border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeViewMode('as');
                      setEditingSummit(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: goalMode === 'asmeninis' ? 'var(--accent)' : 'transparent',
                      color: goalMode === 'asmeninis' ? 'var(--accent-contrast)' : 'var(--text-muted)',
                    }}
                  >
                    <User className="w-3.5 h-3.5" />
                    {scopeLabels.as}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeViewMode('musu');
                      setEditingSummit(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: goalMode === 'bendras' ? 'var(--shared)' : 'transparent',
                      color: goalMode === 'bendras' ? 'var(--shared-contrast)' : 'var(--text-muted)',
                    }}
                  >
                    <Users className="w-3.5 h-3.5" />
                    {scopeLabels.bendras}
                  </button>
                </div>
              </div>
              <div className="flex items-baseline gap-1">
                <h2 className="font-serif-display text-6xl sm:text-7xl font-semibold leading-none tracking-tight">2027</h2>
                <span className="w-3 h-3 rounded-full inline-block mb-1" style={{ backgroundColor: accentVar, boxShadow: `0 0 18px ${accentVar}` }} />
              </div>
              {editingSummit ? (
                <div className="space-y-2.5">
                  <input type="text" value={summitTitleDraft} onChange={(e) => setSummitTitleDraft(e.target.value)} className="input-field font-serif-display text-xl font-semibold" />
                  <textarea rows={2} value={summitNoteDraft} onChange={(e) => setSummitNoteDraft(e.target.value)} className="input-field text-xs resize-none" />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateActiveMountain((prev) => ({
                          ...prev,
                          summitTitle: summitTitleDraft.trim() || prev.summitTitle,
                          summitNote: summitNoteDraft.trim(),
                        }));
                        setEditingSummit(false);
                      }}
                      className="btn-primary text-xs"
                    >
                      Išsaugoti
                    </button>
                    <button type="button" onClick={() => setEditingSummit(false)} className="btn-ghost text-xs">
                      Atšaukti
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base sm:text-lg font-semibold leading-snug">{activeMountain.summitTitle}</h3>
                    <button
                      type="button"
                      onClick={() => {
                        setSummitTitleDraft(activeMountain.summitTitle);
                        setSummitNoteDraft(activeMountain.summitNote);
                        setEditingSummit(true);
                      }}
                      className="p-1.5 rounded-lg border opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {activeMountain.summitNote && (
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {activeMountain.summitNote}
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span style={{ color: 'var(--text-muted)' }}>Kelionė į viršūnę</span>
                <span className="font-semibold">
                  <span style={{ color: accentVar }}>{mountainStats.done}</span> / {mountainStats.total} žingsnių ({mountainStats.pct}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-hover)' }}>
                <div
                  className="h-full rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${Math.max(2, mountainStats.pct)}%`, backgroundColor: accentVar, boxShadow: `0 0 14px ${accentVar}` }}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 flex items-end justify-center pt-3 px-2" style={{ backgroundColor: 'var(--wire-fill)' }}>
            <TopographicMountain
              camps={activeMountain.camps}
              selectedQuarter={selectedQuarter}
              onSelectQuarter={setSelectedQuarter}
              overallProgress={mountainStats.pct}
              accentVar={accentVar}
            />
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5 border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {activeMountain.camps.map((camp) => {
              const pct = getCampProgress(camp);
              const active = selectedQuarter === camp.quarter;
              return (
                <button
                  key={camp.quarter}
                  type="button"
                  onClick={() => setSelectedQuarter(camp.quarter)}
                  className="p-3.5 rounded-xl border text-left cursor-pointer card-interactive"
                  style={{
                    backgroundColor: active ? (goalMode === 'bendras' ? 'var(--shared-soft)' : 'var(--accent-soft)') : 'var(--bg-elevated)',
                    borderColor: active ? accentVar : 'var(--border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-subtle)' }}>
                      {camp.periodLabel}
                    </span>
                    <span className="text-xs font-bold tabular-nums" style={{ color: accentVar }}>
                      {pct}%
                    </span>
                  </div>
                  <p className="text-sm font-semibold mt-1 leading-snug">{camp.campName}</p>
                  <div className="h-1 rounded-full mt-2.5 overflow-hidden" style={{ backgroundColor: 'var(--border)' }}>
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: accentVar }} />
                  </div>
                </button>
              );
            })}
          </div>

          <div key={`camp-${selectedQuarter}-${goalMode}`} className="card-soft p-4 sm:p-5 space-y-4 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={activeCamp.campName}
                onChange={(e) => updateActiveCamp((c) => ({ ...c, campName: e.target.value }))}
                className="input-field font-semibold"
              />
              <input
                type="text"
                value={activeCamp.intention}
                onChange={(e) => updateActiveCamp((c) => ({ ...c, intention: e.target.value }))}
                placeholder="Ketvirčio intencija..."
                className="input-field"
              />
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {activeCamp.milestones.map((ms) => (
                <li
                  key={ms.id}
                  className="flex items-center gap-2.5 p-2.5 rounded-lg border transition-colors"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveCamp((c) => ({
                        ...c,
                        milestones: c.milestones.map((m) => (m.id === ms.id ? { ...m, done: !m.done } : m)),
                      }))
                    }
                    className="w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: ms.done ? accentVar : 'transparent',
                      borderColor: ms.done ? accentVar : 'var(--border-strong)',
                      color: goalMode === 'bendras' ? 'var(--shared-contrast)' : 'var(--accent-contrast)',
                    }}
                  >
                    {ms.done && <Check className="w-3 h-3" />}
                  </button>
                  <span className={`flex-1 text-xs sm:text-sm ${ms.done ? 'line-through opacity-60' : ''}`}>{ms.text}</span>
                  <button
                    type="button"
                    onClick={() => updateActiveCamp((c) => ({ ...c, milestones: c.milestones.filter((m) => m.id !== ms.id) }))}
                    className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={handleAddMilestone} className="flex gap-2">
              <input
                type="text"
                value={newMilestoneText}
                onChange={(e) => setNewMilestoneText(e.target.value)}
                placeholder="Pridėti ketvirčio žingsnį..."
                className="input-field"
              />
              <button type="submit" disabled={!newMilestoneText.trim()} className="btn-primary shrink-0">
                <Plus className="w-4 h-4" />
                Pridėti
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="p-5 sm:p-6 space-y-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-serif-display text-3xl sm:text-4xl font-semibold leading-none">Metų apžvalga · 365 dienos</h3>
              <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>
                Aktyvios dienos: <strong style={{ color: 'var(--text)' }}>{yearStats.activeCount}</strong> · Poilsio dienos:{' '}
                <strong style={{ color: 'var(--rest)' }}>{yearStats.restCount}</strong> · Šviesi nuotaika (4–5):{' '}
                <strong style={{ color: 'var(--accent)' }}>{yearStats.highMoodCount}</strong>
              </p>
              {matrixView === 'juosta' && (
                <p className="text-[11px] mt-1" style={{ color: 'var(--text-subtle)' }}>
                  {dragEvent
                    ? `Perkeliama: ${formatShortLithuanianDate(dragEvent.previewStart)} – ${formatShortLithuanianDate(dragEvent.previewEnd)}`
                    : 'Patarimas: įvykių juostas galima tempti kairėn / dešinėn arba ištempti už jų kraštų.'}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg p-0.5 border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
                <button
                  type="button"
                  onClick={() => setMatrixView('juosta')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: matrixView === 'juosta' ? 'var(--surface-hover)' : 'transparent',
                    color: matrixView === 'juosta' ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  <Rows3 className="w-3.5 h-3.5" />
                  Laiko juosta
                </button>
                <button
                  type="button"
                  onClick={() => setMatrixView('tinklelis')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: matrixView === 'tinklelis' ? 'var(--surface-hover)' : 'transparent',
                    color: matrixView === 'tinklelis' ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                  Ritmo tinklelis
                </button>
              </div>
              <button type="button" onClick={() => openNewEventModal()} className="btn-primary text-xs">
                <Plus className="w-4 h-4" />
                Pridėti įvykį
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {matrixView === 'juosta' ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setKindFilter('visi')}
                  className="px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: kindFilter === 'visi' ? 'var(--surface-hover)' : 'transparent',
                    borderColor: kindFilter === 'visi' ? 'var(--border-strong)' : 'var(--border)',
                    color: kindFilter === 'visi' ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  Visi įvykiai
                </button>
                {(Object.keys(SPAN_KIND_META) as YearSpanKind[]).map((k) => {
                  const meta = SPAN_KIND_META[k];
                  const Icon = meta.icon;
                  const active = kindFilter === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setKindFilter(active ? 'visi' : k)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: active ? meta.bg : 'transparent',
                        borderColor: active ? meta.border : 'var(--border)',
                        color: active ? 'var(--text)' : 'var(--text-muted)',
                      }}
                    >
                      <Icon className="w-3 h-3" style={{ color: meta.border }} />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'visos', label: 'Visos dienos' },
                    { id: 'aktyvios', label: 'Aktyvios' },
                    { id: 'poilsis', label: 'Poilsio dienos' },
                    { id: 'nuotaika', label: 'Nuotaika 4–5' },
                    { id: 'energija', label: 'Energija 4–5' },
                    { id: 'fokusai', label: 'Atlikti fokusai' },
                  ] as { id: GridFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setGridFilter(f.id)}
                    className="px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: gridFilter === f.id ? 'var(--accent)' : 'var(--bg-elevated)',
                      borderColor: gridFilter === f.id ? 'var(--accent)' : 'var(--border)',
                      color: gridFilter === f.id ? 'var(--accent-contrast)' : 'var(--text-muted)',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1 shrink-0">
              {([0, 1, 2, 3, 4] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuarterFilter(q)}
                  className="px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: quarterFilter === q ? 'var(--surface-hover)' : 'transparent',
                    borderColor: quarterFilter === q ? 'var(--border-strong)' : 'var(--border)',
                    color: quarterFilter === q ? 'var(--text)' : 'var(--text-muted)',
                  }}
                >
                  {q === 0 ? 'Visi' : `${['', 'I', 'II', 'III', 'IV'][q]} ketv.`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {matrixView === 'juosta' ? (
          <div className="overflow-x-auto">
            <div className="min-w-[920px] select-none">
              {visibleMonths.map((month) => {
                const dim = getDaysInMonth(month);
                const segments = layoutMonthSegments(visibleYearEvents, month);
                const maxLanes = segments.reduce((m, s) => Math.max(m, s.lane + 1), 0);
                const rowMinHeight = 36 + Math.max(1, maxLanes) * 23;
                const summary = monthSummaries[month];
                return (
                  <div key={month} className="flex items-stretch border-b" style={{ borderColor: 'var(--grid-line)', minHeight: `${rowMinHeight}px` }}>
                    <div
                      className="w-16 shrink-0 px-2.5 py-2 flex items-start border-r text-base font-serif-display font-semibold"
                      style={{ borderColor: 'var(--grid-line)', backgroundColor: 'var(--bg-elevated)' }}
                    >
                      {MONTHS_SHORT_LT[month - 1]}
                    </div>
                    <div data-month-grid className="flex-1 relative grid" style={{ gridTemplateColumns: 'repeat(31, minmax(0, 1fr))' }}>
                      {Array.from({ length: 31 }, (_, idx) => {
                        const dayNum = idx + 1;
                        if (dayNum > dim) {
                          return (
                            <div
                              key={dayNum}
                              className="border-r"
                              style={{ borderColor: 'var(--grid-line)', backgroundColor: 'color-mix(in srgb, var(--bg) 70%, transparent)' }}
                            />
                          );
                        }
                        const dk = toDateKey(YEAR, month, dayNum);
                        const isWeekend = getMondayWeekdayIndex(dk) >= 5;
                        const rec = data.days[dk];
                        const log = rec?.byPerson[role];
                        const isRest = Boolean(log?.isRestDay);
                        const isActive = isDayActiveForPerson(rec, role, settings);
                        const isSelected = selectedGridDate === dk;
                        return (
                          <button
                            key={dk}
                            type="button"
                            onClick={() => setSelectedGridDate(dk)}
                            className="relative border-r flex flex-col items-start justify-start pt-1 px-1 text-left cursor-pointer hover:bg-[var(--surface-hover)] transition-colors"
                            style={{
                              borderColor: 'var(--grid-line)',
                              backgroundColor: isSelected ? 'var(--accent-soft)' : isWeekend ? 'var(--weekend-bg)' : 'transparent',
                            }}
                          >
                            <span
                              className="inline-flex items-center justify-center w-4.5 h-4.5 text-[10px] font-medium tabular-nums rounded-full"
                              style={{
                                color: isRest ? 'var(--rest)' : isSelected ? 'var(--accent)' : 'var(--text-muted)',
                                border: isRest ? '1.4px solid var(--rest)' : '1px solid transparent',
                              }}
                            >
                              {dayNum}
                            </span>
                            {isActive && !isRest && (
                              <span className="absolute top-1.5 right-1 w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)', opacity: 0.8 }} />
                            )}
                          </button>
                        );
                      })}

                      {/* Tempiamos ir už kraštų ištempiamos metų įvykių juostos */}
                      <div className="pointer-events-none absolute inset-x-0 top-[28px] bottom-1">
                        {segments.map((seg) => {
                          const meta = SPAN_KIND_META[seg.event.kind];
                          const Icon = meta.icon;
                          const isShared = seg.event.scope === 'bendras';
                          const barBorder = isShared ? 'var(--shared)' : 'var(--accent)';
                          const barBg = isShared
                            ? 'color-mix(in srgb, var(--shared) 22%, var(--surface))'
                            : 'color-mix(in srgb, var(--accent) 22%, var(--surface))';
                          const isBeingDragged = dragEvent?.eventId === seg.event.id;
                          return (
                            <div
                              key={`${seg.event.id}-${month}`}
                              onPointerDown={(e) => startEventDrag(e, seg.event, 'move')}
                              onPointerMove={isBeingDragged && dragEvent.mode === 'move' ? moveEventDrag : undefined}
                              onPointerUp={isBeingDragged && dragEvent.mode === 'move' ? (e) => endEventDrag(e, seg.event) : undefined}
                              onPointerCancel={isBeingDragged && dragEvent.mode === 'move' ? (e) => endEventDrag(e, seg.event) : undefined}
                              title={`${seg.event.title} · ${isShared ? scopeLabels.bendras : scopeLabels.as} (${formatShortLithuanianDate(seg.event.startDate)} – ${formatShortLithuanianDate(seg.event.endDate)}) · Tempkite arba spustelėkite redagavimui`}
                              className={`pointer-events-auto group absolute h-[19px] rounded-[5px] border text-[10px] font-medium flex items-center gap-1 touch-none ${
                                isBeingDragged
                                  ? 'cursor-grabbing z-30 shadow-lg ring-1 ring-[var(--accent)]'
                                  : 'cursor-grab hover:brightness-110 transition-[filter,box-shadow]'
                              }`}
                              style={{
                                left: `calc(${((seg.startDay - 1) / 31) * 100}% + 2px)`,
                                width: `calc(${((seg.endDay - seg.startDay + 1) / 31) * 100}% - 4px)`,
                                top: `${seg.lane * 22}px`,
                                backgroundColor: barBg,
                                borderColor: barBorder,
                                color: 'var(--text)',
                              }}
                            >
                              {/* Kairysis trukmės tempimo kraštas */}
                              {!seg.startsBeforeMonth && (
                                <span
                                  onPointerDown={(e) => startEventDrag(e, seg.event, 'resize-start')}
                                  onPointerMove={isBeingDragged && dragEvent.mode === 'resize-start' ? moveEventDrag : undefined}
                                  onPointerUp={isBeingDragged && dragEvent.mode === 'resize-start' ? (e) => endEventDrag(e, seg.event) : undefined}
                                  onPointerCancel={isBeingDragged && dragEvent.mode === 'resize-start' ? (e) => endEventDrag(e, seg.event) : undefined}
                                  className="w-2 h-full shrink-0 cursor-ew-resize flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Keisti pradžios datą"
                                >
                                  <span className="w-[2px] h-2.5 rounded-full" style={{ backgroundColor: barBorder }} />
                                </span>
                              )}

                              <span className={`flex-1 flex items-center gap-1 truncate ${seg.startsBeforeMonth ? 'pl-1.5' : ''} ${seg.endsAfterMonth ? 'pr-1.5' : ''}`}>
                                <Icon className="w-2.5 h-2.5 shrink-0" style={{ color: barBorder }} />
                                <span className="truncate">{seg.event.title}</span>
                              </span>

                              {/* Dešinysis trukmės tempimo kraštas */}
                              {!seg.endsAfterMonth && (
                                <span
                                  onPointerDown={(e) => startEventDrag(e, seg.event, 'resize-end')}
                                  onPointerMove={isBeingDragged && dragEvent.mode === 'resize-end' ? moveEventDrag : undefined}
                                  onPointerUp={isBeingDragged && dragEvent.mode === 'resize-end' ? (e) => endEventDrag(e, seg.event) : undefined}
                                  onPointerCancel={isBeingDragged && dragEvent.mode === 'resize-end' ? (e) => endEventDrag(e, seg.event) : undefined}
                                  className="w-2 h-full shrink-0 cursor-ew-resize flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Keisti pabaigos datą"
                                >
                                  <span className="w-[2px] h-2.5 rounded-full" style={{ backgroundColor: barBorder }} />
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div
                      className="w-16 shrink-0 px-2 py-2 flex flex-col items-end justify-center text-right tabular-nums"
                      style={{ backgroundColor: 'var(--bg-elevated)' }}
                    >
                      {summary.pct !== null ? (
                        <>
                          <span className="text-xs font-bold" style={{ color: 'var(--accent)' }}>
                            {summary.pct}%
                          </span>
                          <span className="text-[9.5px]" style={{ color: 'var(--text-subtle)' }}>
                            {summary.active}a · {summary.rest}p
                          </span>
                        </>
                      ) : (
                        <span className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                          —
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 space-y-2.5 overflow-x-auto">
            {visibleMonths.map((month) => (
              <div key={month} className="flex items-center gap-2.5 min-w-[580px]">
                <span className="w-10 text-xs font-semibold shrink-0" style={{ color: 'var(--text-muted)' }}>
                  {MONTHS_SHORT_LT[month - 1]}
                </span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: getDaysInMonth(month) }, (_, i) => {
                    const dk = toDateKey(YEAR, month, i + 1);
                    const rec = data.days[dk];
                    const log = rec?.byPerson[role];
                    const isRest = Boolean(log?.isRestDay);
                    const isActive = isDayActiveForPerson(rec, role, settings);
                    let matches = true;
                    if (gridFilter === 'aktyvios') matches = isActive;
                    else if (gridFilter === 'poilsis') matches = isRest;
                    else if (gridFilter === 'nuotaika') matches = log?.mood !== null && (log?.mood ?? 0) >= 4;
                    else if (gridFilter === 'energija') matches = log?.energy !== null && (log?.energy ?? 0) >= 4;
                    else if (gridFilter === 'fokusai') matches = Boolean(log?.focuses.some((f) => f.done));
                    const bg = gridFilter !== 'visos' && !matches ? 'var(--surface-soft)' : isRest ? 'var(--rest)' : isActive ? 'var(--accent)' : 'var(--surface-soft)';
                    return (
                      <button
                        key={dk}
                        type="button"
                        onClick={() => setSelectedGridDate(dk)}
                        className="w-4.5 h-4.5 rounded-[4px] cursor-pointer shrink-0 transition-transform hover:scale-115"
                        style={{
                          backgroundColor: bg,
                          opacity: gridFilter !== 'visos' && !matches ? 0.3 : 1,
                          border: !isRest && !isActive ? '1px solid var(--border)' : 'none',
                          outline: selectedGridDate === dk ? '2px solid var(--text)' : 'none',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="p-4 sm:p-5 border-t" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}>
          <div className="card-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-sm">{formatLithuanianDate(selectedGridDate)}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-md border" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                  {['', 'I', 'II', 'III', 'IV'][getQuarterFromDate(selectedGridDate)]} ketvirtis
                </span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {selectedDayLog ? (
                  `Nuotaika: ${selectedDayLog.mood ?? '—'}/5 · Energija: ${selectedDayLog.energy ?? '—'}/5`
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Šiai dienai dar nėra įrašų.
                  </span>
                )}
              </p>
            </div>
            <button type="button" onClick={() => onOpenDateInToday(selectedGridDate)} className="btn-primary text-xs shrink-0">
              Atverti Šiandienoje
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {eventModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
            style={{ backgroundColor: 'rgba(4, 5, 8, 0.82)', backdropFilter: 'blur(8px)' }}
            onClick={() => setEventModalOpen(false)}
          >
            <form onSubmit={handleSaveYearEvent} onClick={(e) => e.stopPropagation()} className="card w-full max-w-md p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-display text-2xl font-semibold">{editingEventId ? 'Redaguoti metų įvykį' : 'Naujas metų įvykis'}</h3>
                <button type="button" onClick={() => setEventModalOpen(false)} className="p-1.5 rounded-lg cursor-pointer" style={{ color: 'var(--text-muted)' }} aria-label="Uždaryti">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input type="text" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="Pavadinimas..." className="input-field" required autoFocus />
              <div className="grid grid-cols-2 gap-3">
                <input type="date" min={MIN_DATE_KEY} max={MAX_DATE_KEY} value={evStart} onChange={(e) => setEvStart(e.target.value)} className="input-field text-xs" />
                <input type="date" min={MIN_DATE_KEY} max={MAX_DATE_KEY} value={evEnd} onChange={(e) => setEvEnd(e.target.value)} className="input-field text-xs" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(SPAN_KIND_META) as YearSpanKind[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setEvKind(k)}
                    className="px-2.5 py-1 rounded-lg border text-xs cursor-pointer"
                    style={{
                      backgroundColor: evKind === k ? SPAN_KIND_META[k].bg : 'var(--bg-elevated)',
                      borderColor: evKind === k ? SPAN_KIND_META[k].border : 'var(--border)',
                    }}
                  >
                    {SPAN_KIND_META[k].label}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                {editingEventId ? (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateData((prev) => ({ ...prev, yearEvents: prev.yearEvents.filter((e) => e.id !== editingEventId) }));
                      setEventModalOpen(false);
                    }}
                    className="btn-ghost text-xs"
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Ištrinti
                  </button>
                ) : (
                  <ScopeBadge scope={evScope} />
                )}
                <div className="flex items-center gap-2">
                  <ScopeSelector value={evScope} onChange={setEvScope} compact />
                  <button type="submit" className="btn-primary text-xs">
                    Išsaugoti
                  </button>
                </div>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
