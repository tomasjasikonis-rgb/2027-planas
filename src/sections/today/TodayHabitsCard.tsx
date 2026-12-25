import React from 'react';
import { Check, Droplets, Flame, Minus, Plus, Trash2 } from 'lucide-react';
import { DailyHabit, ViewMode, VisibilityScope } from '../../types';
import { TodayCardSize } from '../../lib/todayLayout';
import { ScopeSelector } from '../../components/ScopeBadge';

interface TodayHabitsCardProps {
  wrapperProps: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };
  editToolbar: React.ReactNode;
  headerButton: React.ReactNode;
  collapsed: boolean;
  onToggleCollapse: () => void;
  cardSize: TodayCardSize;
  viewMode: ViewMode;
  scopeLabels: { as: string; bendras: string };
  visibleHabits: DailyHabit[];
  waterLiters: number;
  habitsDoneMap: Record<string, boolean>;
  habitsCompletedCount: number;
  habitFormOpen: boolean;
  habitInput: string;
  habitScope: VisibilityScope;
  onSetHabitFormOpen: (open: boolean) => void;
  onChangeHabitInput: (val: string) => void;
  onChangeHabitScope: (scope: VisibilityScope) => void;
  onStepWater: (targetL: number) => void;
  onToggleHabit: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onAddHabit: (e: React.FormEvent) => void;
}

export function TodayHabitsCard({
  wrapperProps,
  editToolbar,
  headerButton,
  collapsed,
  onToggleCollapse,
  cardSize,
  viewMode,
  scopeLabels,
  visibleHabits,
  waterLiters,
  habitsDoneMap,
  habitsCompletedCount,
  habitFormOpen,
  habitInput,
  habitScope,
  onSetHabitFormOpen,
  onChangeHabitInput,
  onChangeHabitScope,
  onStepWater,
  onToggleHabit,
  onDeleteHabit,
  onAddHabit,
}: TodayHabitsCardProps) {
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
            <div className="flex flex-wrap gap-1.5">
              {visibleHabits.map((habit) => {
                const targetL = habit.waterTargetL ?? 2;
                const done = habit.isWater ? waterLiters >= targetL : Boolean(habitsDoneMap[habit.id]);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => (habit.isWater ? onStepWater(targetL) : onToggleHabit(habit.id))}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors max-w-full"
                    style={{
                      backgroundColor: done ? 'var(--rest-soft)' : 'var(--surface-soft)',
                      borderColor: done ? 'var(--rest)' : 'var(--border)',
                      color: done ? 'var(--rest)' : 'var(--text)',
                    }}
                    title={habit.isWater ? `${habit.title} · ${waterLiters}L (+0.25L)` : habit.title}
                  >
                    {done && <Check className="w-3 h-3 shrink-0" />}
                    <span className="truncate">
                      {habit.title}
                      {habit.isWater ? ` ${waterLiters}L` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10.5px] tabular-nums" style={{ color: 'var(--text-subtle)' }}>
              Atlikta: {habitsCompletedCount} / {visibleHabits.length}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className={cardSize === 'L' ? 'grid grid-cols-1 xl:grid-cols-2 gap-x-3 gap-y-1.5' : 'space-y-2'}>
              {visibleHabits.map((habit) => {
                const targetL = habit.waterTargetL ?? 2;
                const done = habit.isWater ? waterLiters >= targetL : Boolean(habitsDoneMap[habit.id]);
                const isShared = habit.scope === 'bendras';
                return (
                  <div
                    key={habit.id}
                    className="group flex items-center justify-between gap-2 py-1.5 px-2 rounded-xl hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => (habit.isWater ? onStepWater(targetL) : onToggleHabit(habit.id))}
                      className="flex-1 flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                    >
                      <span
                        className="w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors"
                        style={{
                          backgroundColor: done ? 'var(--rest)' : 'transparent',
                          borderColor: done ? 'var(--rest)' : 'var(--border-strong)',
                          color: done ? 'var(--accent-contrast)' : 'var(--text-muted)',
                        }}
                      >
                        {done && <Check className="w-3 h-3" />}
                      </span>
                      <span className="text-xs sm:text-[13px] truncate">
                        {habit.title}
                        {habit.isWater && (
                          <span className="ml-1.5 font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                            · {waterLiters}L
                          </span>
                        )}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isShared && (
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--shared)' }} title={scopeLabels.bendras} />
                      )}
                      {habit.isWater ? (
                        <button
                          type="button"
                          onClick={() => onStepWater(targetL)}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] font-medium cursor-pointer hover:bg-[var(--surface-soft)]"
                          style={{ color: '#60a5fa' }}
                          title="Pridėti +0.25L"
                        >
                          <Droplets className="w-3.5 h-3.5" />
                          +0.25
                        </button>
                      ) : habit.streakDays ? (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums" style={{ color: '#f59e0b' }}>
                          <Flame className="w-3 h-3" />
                          {habit.streakDays} d.
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => onDeleteHabit(habit.id)}
                        className="opacity-0 group-hover:opacity-70 hover:!opacity-100 p-0.5 cursor-pointer transition-opacity"
                        style={{ color: 'var(--danger)' }}
                        aria-label="Pašalinti įprotį"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {habitFormOpen ? (
              <form onSubmit={onAddHabit} className="space-y-2 pt-1 animate-fade-in">
                <input
                  type="text"
                  value={habitInput}
                  onChange={(e) => onChangeHabitInput(e.target.value)}
                  placeholder="Naujas įprotis (pvz., 15 min. tempimo)..."
                  className="input-field !py-1.5 text-xs"
                  autoFocus
                />
                <div className="flex items-center justify-between gap-2">
                  <ScopeSelector value={habitScope} onChange={onChangeHabitScope} compact />
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => onSetHabitFormOpen(false)} className="btn-ghost !py-1 !px-2 text-xs">
                      Atšaukti
                    </button>
                    <button type="submit" disabled={!habitInput.trim()} className="btn-primary !py-1 !px-3 text-xs">
                      Pridėti
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="flex items-center justify-between pt-1 px-2 text-xs" style={{ color: 'var(--text-subtle)' }}>
                <button
                  type="button"
                  onClick={() => {
                    onChangeHabitScope(viewMode === 'musu' ? 'bendras' : 'as');
                    onSetHabitFormOpen(true);
                  }}
                  className="cursor-pointer hover:text-[var(--text)] transition-colors"
                >
                  + Pridėti įprotį...
                </button>
                <span className="tabular-nums">
                  (Įpročiai: {habitsCompletedCount} iš {visibleHabits.length})
                </span>
              </div>
            )}
          </div>
        ))}
    </section>
  );
}
