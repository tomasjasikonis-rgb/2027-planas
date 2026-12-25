import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Grid3X3,
  Plus,
  Rows3,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { AppData, MountainPlan, PersonRole, QuarterCamp, ViewMode, VisibilityScope, YearSpanEvent, YearSpanKind } from '../types';
import {
  addDays,
  formatShortLithuanianDate,
  getAll2027Dates,
  getDefault2027Today,
  getDaysInMonth,
  toDateKey,
  YEAR,
} from '../lib/dates2027';
import { isDayActiveForPerson } from '../lib/rhythm';
import { createId } from '../lib/storage';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { TopographicMountain } from '../components/TopographicMountain';
import { useScopeLabels } from '../components/ScopeBadge';
import {
  DragEventState,
  getCampProgress,
  getMountainStats,
  GridFilter,
  SPAN_KIND_META,
} from './mountain/mountainHelpers';
import { YearMatrixViews } from './mountain/YearMatrixViews';
import { YearEventModal } from './mountain/YearEventModal';

interface MountainSectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onOpenDateInToday: (dateKey: string) => void;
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

        <YearMatrixViews
          data={data}
          role={role}
          settings={settings}
          scopeLabels={scopeLabels}
          matrixView={matrixView}
          gridFilter={gridFilter}
          visibleMonths={visibleMonths}
          visibleYearEvents={visibleYearEvents}
          monthSummaries={monthSummaries}
          selectedGridDate={selectedGridDate}
          selectedDayLog={selectedDayLog}
          dragEvent={dragEvent}
          onSelectGridDate={setSelectedGridDate}
          onStartEventDrag={startEventDrag}
          onMoveEventDrag={moveEventDrag}
          onEndEventDrag={endEventDrag}
          onOpenDateInToday={onOpenDateInToday}
        />
      </section>

      <YearEventModal
        open={eventModalOpen}
        editingEventId={editingEventId}
        evTitle={evTitle}
        evStart={evStart}
        evEnd={evEnd}
        evKind={evKind}
        evScope={evScope}
        onChangeTitle={setEvTitle}
        onChangeStart={setEvStart}
        onChangeEnd={setEvEnd}
        onChangeKind={setEvKind}
        onChangeScope={setEvScope}
        onDelete={() => {
          onUpdateData((prev) => ({ ...prev, yearEvents: prev.yearEvents.filter((e) => e.id !== editingEventId) }));
          setEventModalOpen(false);
        }}
        onSave={handleSaveYearEvent}
        onClose={() => setEventModalOpen(false)}
      />
    </div>
  );
}
