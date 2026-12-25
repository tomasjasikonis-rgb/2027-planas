import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { ViewMode } from '../../types';
import { TodayCardSize } from '../../lib/todayLayout';

interface TodayProgressCardProps {
  wrapperProps: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };
  editToolbar: React.ReactNode;
  headerButton: React.ReactNode;
  collapsed: boolean;
  onToggleCollapse: () => void;
  cardSize: TodayCardSize;
  viewMode: ViewMode;
  activeModeColor: string;
  scopeLabels: { as: string; bendras: string };
  progressPct: number;
  progressDoneCount: number;
  progressTotalCount: number;
}

export function TodayProgressCard({
  wrapperProps,
  editToolbar,
  headerButton,
  collapsed,
  onToggleCollapse,
  cardSize,
  viewMode,
  activeModeColor,
  scopeLabels,
  progressPct,
  progressDoneCount,
  progressTotalCount,
}: TodayProgressCardProps) {
  const ringR = 50;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (progressPct / 100) * ringCirc;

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
          title={collapsed ? 'Išskleisti' : 'Sutraukti'}
        >
          {collapsed ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!collapsed &&
        (cardSize === 'S' ? (
          (() => {
            const miniR = 24;
            const miniCirc = 2 * Math.PI * miniR;
            const miniOffset = miniCirc - (progressPct / 100) * miniCirc;
            return (
              <div className="flex items-center gap-3.5 py-0.5">
                <div className="relative w-16 h-16 shrink-0">
                  <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                    <circle cx="32" cy="32" r={miniR} fill="none" stroke="var(--border-strong)" strokeWidth="6" />
                    <circle
                      cx="32"
                      cy="32"
                      r={miniR}
                      fill="none"
                      stroke={activeModeColor}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={miniCirc}
                      strokeDashoffset={miniOffset}
                      style={{ transition: 'stroke-dashoffset 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-extrabold tabular-nums leading-none" style={{ color: activeModeColor }}>
                      {progressPct}%
                    </span>
                  </div>
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold leading-snug">
                    {progressTotalCount === 0
                      ? 'Dar nėra užduočių'
                      : `${progressDoneCount} iš ${progressTotalCount} atlikta`}
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {progressTotalCount === 0
                      ? `„${viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}“ sąrašas tuščias`
                      : progressTotalCount - progressDoneCount === 0
                        ? 'Viskas atlikta!'
                        : `Liko: ${progressTotalCount - progressDoneCount}`}
                  </p>
                </div>
              </div>
            );
          })()
        ) : (
          <div
            className={`flex items-center justify-center py-2 ${
              cardSize === 'L' ? 'flex-row gap-6 px-3' : 'flex-col space-y-3'
            }`}
          >
            <div className="relative w-32 h-32 shrink-0">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={ringR} fill="none" stroke="var(--border-strong)" strokeWidth="8" />
                <circle
                  cx="60"
                  cy="60"
                  r={ringR}
                  fill="none"
                  stroke={activeModeColor}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  style={{
                    transition: 'stroke-dashoffset 550ms cubic-bezier(0.22, 1, 0.36, 1)',
                    filter: `drop-shadow(0 0 10px ${viewMode === 'musu' ? 'var(--shared-glow)' : 'var(--accent-glow)'})`,
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold tabular-nums leading-none" style={{ color: activeModeColor }}>
                  {progressPct}%
                </span>
                <span className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  baigta
                </span>
              </div>
            </div>
            <div className={cardSize === 'L' ? 'space-y-2 text-left' : 'text-center'}>
              <p className="text-xs sm:text-sm font-medium">
                {progressTotalCount === 0
                  ? viewMode === 'musu'
                    ? `Dar nėra „${scopeLabels.bendras}“ užduočių šiai dienai`
                    : `Dar nėra „${scopeLabels.as}“ užduočių šiai dienai`
                  : `${progressDoneCount} iš ${progressTotalCount} „${viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}“ užduočių įvykdyta`}
              </p>
              {cardSize === 'L' && (
                <div className="flex flex-wrap gap-2 text-xs">
                  <span
                    className="px-2.5 py-1 rounded-xl border font-semibold tabular-nums"
                    style={{ backgroundColor: 'var(--rest-soft)', borderColor: 'var(--rest)', color: 'var(--rest)' }}
                  >
                    Atlikta: {progressDoneCount}
                  </span>
                  <span
                    className="px-2.5 py-1 rounded-xl border font-semibold tabular-nums"
                    style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  >
                    Liko: {Math.max(0, progressTotalCount - progressDoneCount)}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
    </section>
  );
}
