import React from 'react';
import { ArrowRight, Check, Minus, Pencil, Plus } from 'lucide-react';
import { EveningPace, PersonDayLog } from '../../types';
import { MAX_DATE_KEY } from '../../lib/dates2027';
import { TodayCardSize } from '../../lib/todayLayout';
import { PACE_OPTIONS } from './todayHelpers';

interface TodayEveningCardProps {
  wrapperProps: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };
  editToolbar: React.ReactNode;
  headerButton: React.ReactNode;
  collapsed: boolean;
  onToggleCollapse: () => void;
  cardSize: TodayCardSize;
  log: PersonDayLog;
  selectedDate: string;
  undoneTasksCount: number;
  onChangePace: (pace: EveningPace) => void;
  onChangeBestWin: (text: string) => void;
  onToggleCompleted: () => void;
  onMoveUndoneToTomorrow: () => void;
}

export function TodayEveningCard({
  wrapperProps,
  editToolbar,
  headerButton,
  collapsed,
  onToggleCollapse,
  cardSize,
  log,
  selectedDate,
  undoneTasksCount,
  onChangePace,
  onChangeBestWin,
  onToggleCompleted,
  onMoveUndoneToTomorrow,
}: TodayEveningCardProps) {
  return (
    <section {...wrapperProps}>
      {editToolbar}
      <div className="flex items-center justify-between gap-2">
        {headerButton}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          {collapsed ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!collapsed &&
        (cardSize === 'S' ? (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-1">
              {PACE_OPTIONS.map((opt) => {
                const active = log.eveningPace === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangePace(opt.id)}
                    className="py-1 px-1 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors truncate"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                      color: active ? 'var(--accent)' : 'var(--text-muted)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onToggleCompleted}
              className="w-full py-1.5 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              style={{
                backgroundColor: log.eveningCompleted ? 'var(--rest-soft)' : 'var(--surface-soft)',
                borderColor: log.eveningCompleted ? 'var(--rest)' : 'var(--border-strong)',
                color: log.eveningCompleted ? 'var(--rest)' : 'var(--text)',
              }}
            >
              <Check className="w-3 h-3" />
              {log.eveningCompleted ? 'Užbaigta' : 'Užbaigti apžvalgą'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Kaip praėjo diena?
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {PACE_OPTIONS.map((opt) => {
                  const active = log.eveningPace === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangePace(opt.id)}
                      className="py-1.5 px-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors truncate"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                        color: active ? 'var(--accent)' : 'var(--text-muted)',
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                <Pencil className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                Kas šiandien pavyko geriausiai?
              </label>
              <textarea
                rows={2}
                value={log.eveningBestWin ?? ''}
                onChange={(e) => onChangeBestWin(e.target.value)}
                placeholder="Trumpai užfiksuokite dienos pergalę..."
                className="input-field !py-2 text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span style={{ color: 'var(--text-muted)' }}>
                Neįvykdytos užduotys: <strong style={{ color: 'var(--text)' }}>{undoneTasksCount}</strong>
              </span>
              {undoneTasksCount > 0 && selectedDate < MAX_DATE_KEY && (
                <button
                  type="button"
                  onClick={onMoveUndoneToTomorrow}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer hover:underline"
                  style={{ color: 'var(--accent)' }}
                >
                  Perkelti į rytojų
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleCompleted}
              className="w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              style={{
                backgroundColor: log.eveningCompleted ? 'var(--rest-soft)' : 'var(--surface-soft)',
                borderColor: log.eveningCompleted ? 'var(--rest)' : 'var(--border-strong)',
                color: log.eveningCompleted ? 'var(--rest)' : 'var(--text)',
              }}
            >
              <Check className="w-3.5 h-3.5" />
              {log.eveningCompleted ? 'Dienos apžvalga užbaigta' : 'Užbaigti dienos apžvalgą'}
            </button>
          </div>
        ))}
    </section>
  );
}
