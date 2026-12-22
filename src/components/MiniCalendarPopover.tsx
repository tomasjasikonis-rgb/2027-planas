import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { AppData } from '../types';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import {
  getDefault2027Today,
  getDaysInMonth,
  getMondayWeekdayIndex,
  MIN_DATE_KEY,
  MONTHS_LT,
  parseDateKey,
  toDateKey,
  WEEKDAYS_SHORT_LT,
} from '../lib/dates2027';

interface MiniCalendarPopoverProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  data: AppData;
}

export function MiniCalendarPopover({ selectedDate, onSelectDate, data }: MiniCalendarPopoverProps) {
  const [open, setOpen] = useState(false);
  const initial = parseDateKey(selectedDate);
  const [viewYear, setViewYear] = useState<number>(initial.year);
  const [viewMonth, setViewMonth] = useState<number>(initial.month);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const todayKey = getDefault2027Today();

  useMobileBackClose(open, () => setOpen(false));

  useEffect(() => {
    const parsed = parseDateKey(selectedDate);
    setViewYear(parsed.year);
    setViewMonth(parsed.month);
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

  const dim = getDaysInMonth(viewMonth, viewYear);
  const firstOffset = getMondayWeekdayIndex(toDateKey(viewYear, viewMonth, 1));
  const totalCells = Math.ceil((firstOffset + dim) / 7) * 7;

  const canGoPrev = viewYear > 2026 || (viewYear === 2026 && viewMonth > 12);
  const canGoNext = viewYear < 2027 || (viewYear === 2027 && viewMonth < 12);

  const stepPrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const stepNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="h-11 sm:h-[38px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 sm:px-3 rounded-xl border text-sm font-medium tabular-nums cursor-pointer transition-colors hover:bg-[var(--surface-hover)] active:scale-[0.98]"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: open ? 'var(--accent)' : 'var(--border)',
          color: 'var(--text)',
        }}
        aria-expanded={open}
        aria-label="Atverti mini kalendorių"
      >
        <Calendar className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
        <span>{selectedDate}</span>
      </button>

      {open && (
        <div
          className="fixed inset-x-3 top-20 sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 mx-auto max-w-[320px] sm:w-[280px] rounded-2xl border p-4 sm:p-3.5 z-50 animate-fade-in"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg) 92%, var(--surface))',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderColor: 'var(--border-strong)',
            boxShadow: 'var(--shadow-hover)',
          }}
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b" style={{ borderColor: 'var(--border)' }}>
            <button
              type="button"
              onClick={stepPrevMonth}
              disabled={!canGoPrev}
              className="p-1.5 rounded-lg border cursor-pointer disabled:opacity-35 hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
              aria-label="Ankstesnis mėnuo"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-sans text-base font-bold tracking-[-0.015em]">
              {MONTHS_LT[viewMonth - 1]} {viewYear}
            </span>
            <button
              type="button"
              onClick={stepNextMonth}
              disabled={!canGoNext}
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
              const dk = toDateKey(viewYear, viewMonth, dayNum);
              const isBeforeStart = dk < MIN_DATE_KEY;
              const isSelected = dk === selectedDate;
              const isToday = dk === todayKey;
              const hasTasks = (data.days[dk]?.tasks?.length ?? 0) > 0;
              return (
                <button
                  key={dk}
                  type="button"
                  disabled={isBeforeStart}
                  onClick={() => {
                    onSelectDate(dk);
                    setOpen(false);
                  }}
                  className="relative h-10 sm:h-8 rounded-lg text-sm sm:text-xs font-medium tabular-nums flex items-center justify-center cursor-pointer transition-colors hover:bg-[var(--surface-hover)] active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:bg-transparent"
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
