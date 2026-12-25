import { CalendarDays, Coffee, Flag, MapPin, PartyPopper } from 'lucide-react';
import { MountainPlan, QuarterCamp, YearSpanEvent, YearSpanKind } from '../../types';
import { getDaysInMonth, parseDateKey, toDateKey, YEAR } from '../../lib/dates2027';

export type GridFilter = 'visos' | 'aktyvios' | 'poilsis' | 'nuotaika' | 'energija' | 'fokusai';

export interface DragEventState {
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

export const SPAN_KIND_META: Record<
  YearSpanKind,
  { label: string; icon: typeof MapPin; bg: string; border: string; text: string }
> = {
  kelione: { label: 'Kelionė', icon: MapPin, bg: 'color-mix(in srgb, var(--accent) 24%, var(--surface))', border: 'var(--accent)', text: 'var(--text)' },
  projektas: { label: 'Projektas', icon: Flag, bg: 'var(--surface-hover)', border: 'var(--border-strong)', text: 'var(--text)' },
  poilsis: { label: 'Poilsis', icon: Coffee, bg: 'color-mix(in srgb, var(--rest) 20%, var(--surface))', border: 'var(--rest)', text: 'var(--text)' },
  ivykis: { label: 'Įvykis', icon: CalendarDays, bg: 'color-mix(in srgb, var(--shared) 22%, var(--surface))', border: 'var(--shared)', text: 'var(--text)' },
  svente: { label: 'Šventė', icon: PartyPopper, bg: 'color-mix(in srgb, var(--accent) 22%, var(--surface))', border: 'var(--accent)', text: 'var(--accent)' },
};

export function getCampProgress(camp: QuarterCamp): number {
  if (camp.milestones.length === 0) return 0;
  return Math.round((camp.milestones.filter((m) => m.done).length / camp.milestones.length) * 100);
}

export function getMountainStats(plan: MountainPlan) {
  const all = plan.camps.flatMap((c) => c.milestones);
  const done = all.filter((m) => m.done).length;
  return { done, total: all.length, pct: all.length === 0 ? 0 : Math.round((done / all.length) * 100) };
}

export function layoutMonthSegments(events: YearSpanEvent[], month: number) {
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
