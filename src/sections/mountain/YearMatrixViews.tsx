import React from 'react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { AppData, PersonDayLog, PersonRole, TrackerSettings, YearSpanEvent } from '../../types';
import {
  formatLithuanianDate,
  formatShortLithuanianDate,
  getDaysInMonth,
  getMondayWeekdayIndex,
  getQuarterFromDate,
  MONTHS_SHORT_LT,
  toDateKey,
  YEAR,
} from '../../lib/dates2027';
import { isDayActiveForPerson } from '../../lib/rhythm';
import { DragEventState, GridFilter, layoutMonthSegments, SPAN_KIND_META } from './mountainHelpers';

interface YearMatrixViewsProps {
  data: AppData;
  role: PersonRole;
  settings: TrackerSettings;
  scopeLabels: { as: string; bendras: string };
  matrixView: 'juosta' | 'tinklelis';
  gridFilter: GridFilter;
  visibleMonths: number[];
  visibleYearEvents: YearSpanEvent[];
  monthSummaries: Record<number, { active: number; rest: number; pct: number | null }>;
  selectedGridDate: string;
  selectedDayLog: PersonDayLog | undefined;
  dragEvent: DragEventState | null;
  onSelectGridDate: (dk: string) => void;
  onStartEventDrag: (e: React.PointerEvent<HTMLElement>, ev: YearSpanEvent, mode: DragEventState['mode']) => void;
  onMoveEventDrag: (e: React.PointerEvent<HTMLElement>) => void;
  onEndEventDrag: (e: React.PointerEvent<HTMLElement>, ev: YearSpanEvent) => void;
  onOpenDateInToday: (dateKey: string) => void;
}

export function YearMatrixViews({
  data,
  role,
  settings,
  scopeLabels,
  matrixView,
  gridFilter,
  visibleMonths,
  visibleYearEvents,
  monthSummaries,
  selectedGridDate,
  selectedDayLog,
  dragEvent,
  onSelectGridDate,
  onStartEventDrag,
  onMoveEventDrag,
  onEndEventDrag,
  onOpenDateInToday,
}: YearMatrixViewsProps) {
  return (
    <>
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
                          onClick={() => onSelectGridDate(dk)}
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
                            onPointerDown={(e) => onStartEventDrag(e, seg.event, 'move')}
                            onPointerMove={isBeingDragged && dragEvent.mode === 'move' ? onMoveEventDrag : undefined}
                            onPointerUp={isBeingDragged && dragEvent.mode === 'move' ? (e) => onEndEventDrag(e, seg.event) : undefined}
                            onPointerCancel={isBeingDragged && dragEvent.mode === 'move' ? (e) => onEndEventDrag(e, seg.event) : undefined}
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
                            {!seg.startsBeforeMonth && (
                              <span
                                onPointerDown={(e) => onStartEventDrag(e, seg.event, 'resize-start')}
                                onPointerMove={isBeingDragged && dragEvent.mode === 'resize-start' ? onMoveEventDrag : undefined}
                                onPointerUp={isBeingDragged && dragEvent.mode === 'resize-start' ? (e) => onEndEventDrag(e, seg.event) : undefined}
                                onPointerCancel={isBeingDragged && dragEvent.mode === 'resize-start' ? (e) => onEndEventDrag(e, seg.event) : undefined}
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

                            {!seg.endsAfterMonth && (
                              <span
                                onPointerDown={(e) => onStartEventDrag(e, seg.event, 'resize-end')}
                                onPointerMove={isBeingDragged && dragEvent.mode === 'resize-end' ? onMoveEventDrag : undefined}
                                onPointerUp={isBeingDragged && dragEvent.mode === 'resize-end' ? (e) => onEndEventDrag(e, seg.event) : undefined}
                                onPointerCancel={isBeingDragged && dragEvent.mode === 'resize-end' ? (e) => onEndEventDrag(e, seg.event) : undefined}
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
                      onClick={() => onSelectGridDate(dk)}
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
    </>
  );
}
