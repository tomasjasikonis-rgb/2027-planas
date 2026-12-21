import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppData } from '../types';
import {
  getDefault2027Today,
  getDaysInMonth,
  getMondayWeekdayIndex,
  MONTHS_LT,
  parseDateKey,
  toDateKey,
  WEEKDAYS_SHORT_LT,
  YEAR,
} from '../lib/dates2027';

interface MiniCalendarPopoverProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  data: AppData;
}

export function MiniCalendarPopover({ selectedDate, onSelectDate, data }: MiniCalendarPopoverProps) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<number>(() => parseDateKey(selectedDate).month);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const todayKey = getDefault2027Today();

  useEffect(() => {
    setViewMonth(parseDateKey(selectedDate).month);
  }, [selectedDate]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  const dim = getDaysInMonth(viewMonth);
  const firstOffset = getMondayWeekdayIndex(toDateKey(YEAR, viewMonth, 1));
  const totalCells = Math.ceil((firstOffset + dim) / 7) * 7;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="h-[38px] inline-flex items-center gap-2 px-3 rounded-xl border text-xs sm:text-sm font-medium tabular-nums cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: open ? 'var(--accent)' : 'var(--border)',
          color: 'var(--text)',
        }}
        aria-expanded={open}
        aria-label="Atverti mini kalendorių"
      >
        <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
        <span>{selectedDate}</span>
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-[280px] rounded-2xl border p-3.5 z-50 animate-fade-in"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b" style={{ borderColor: 'var(--border)' }}>
            <button
              type="button"
              onClick={() => setViewMonth((m) => Math.max(1, m - 1))}
              disabled={viewMonth <= 1}
              className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-35 hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              aria-label="Ankstesnis mėnuo"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-serif-display text-lg font-semibold">
              {MONTHS_LT[viewMonth - 1]} {YEAR}
            </span>
            <button
              type="button"
              onClick={() => setViewMonth((m) => Math.min(12, m + 1))}
              disabled={viewMonth >= 12}
              className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-35 hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              aria-label="Kitas mėnuo"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
            {WEEKDAYS_SHORT_LT.map((wd) => (
              <span key={wd} className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-subtle)' }}>
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: totalCells }, (_, idx) => {
              const dayNum = idx - firstOffset + 1;
              if (dayNum < 1 || dayNum > dim) {
                return <span key={`e-${idx}`} className="h-8" />;
              }
              const dk = toDateKey(YEAR, viewMonth, dayNum);
              const isSelected = dk === selectedDate;
              const isToday = dk === todayKey;
              const hasTasks = (data.days[dk]?.tasks?.length ?? 0) > 0;
              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => {
                    onSelectDate(dk);
                    setOpen(false);
                  }}
                  className="relative h-8 rounded-lg text-xs font-medium tabular-nums flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
                  style={{
                    backgroundColor: isSelected ? 'var(--accent)' : isToday ? 'var(--accent-soft)' : 'transparent',
                    color: isSelected ? 'var(--accent-contrast)' : isToday ? 'var(--accent)' : 'var(--text)',
                    border: isToday && !isSelected ? '1px solid var(--accent)' : '1px solid transparent',
                  }}
                >
                  {dayNum}
                  {hasTasks && !isSelected && (
                    <span
                      className="w-1 h-1 rounded-full absolute bottom-1"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 pt-2 border-t flex items-center justify-between text-[11px]" style={{ borderColor: 'var(--border)' }}>
            <button
              type="button"
              onClick={() => {
                onSelectDate(todayKey);
                setOpen(false);
              }}
              className="font-semibold cursor-pointer hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Šiandien ({todayKey})
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              Uždaryti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
