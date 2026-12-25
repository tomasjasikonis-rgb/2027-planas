import React from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { AppData, MonthFocus, MonthPlan, PersonRole, ViewMode, VisibilityScope } from '../../types';
import { getRoleDisplayName } from '../../lib/storage';
import { ScopeBadge, ScopeSelector } from '../../components/ScopeBadge';

interface MonthIntentionsAndFocusesProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  scopeLabels: { as: string; bendras: string };
  monthPlan: MonthPlan;
  visibleFocuses: MonthFocus[];
  focusText: string;
  focusScope: VisibilityScope;
  onChangeFocusText: (val: string) => void;
  onChangeFocusScope: (scope: VisibilityScope) => void;
  onUpdateMonth: (updater: (m: MonthPlan) => MonthPlan) => void;
  onAddMonthFocus: (e: React.FormEvent) => void;
}

export function MonthIntentionsAndFocuses({
  data,
  role,
  viewMode,
  scopeLabels,
  monthPlan,
  visibleFocuses,
  focusText,
  focusScope,
  onChangeFocusText,
  onChangeFocusScope,
  onUpdateMonth,
  onAddMonthFocus,
}: MonthIntentionsAndFocusesProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="card p-5 sm:p-6 lg:col-span-6 space-y-4">
        <h3 className="font-serif-display text-2xl font-semibold">Mėnesio intencija</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium block mb-1" style={{ color: 'var(--accent)' }}>
              Mano intencija ({getRoleDisplayName(data, role)})
            </label>
            <textarea
              rows={2}
              value={monthPlan.intentionByPerson[role]}
              onChange={(e) =>
                onUpdateMonth((m) => ({
                  ...m,
                  intentionByPerson: { ...m.intentionByPerson, [role]: e.target.value },
                }))
              }
              className="input-field resize-none text-sm"
            />
          </div>
          {viewMode === 'musu' && (
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: 'var(--shared)' }}>
                {scopeLabels.bendras} mėnesio intencija
              </label>
              <textarea
                rows={2}
                value={monthPlan.sharedIntention}
                onChange={(e) => onUpdateMonth((m) => ({ ...m, sharedIntention: e.target.value }))}
                className="input-field resize-none text-sm"
              />
            </div>
          )}
        </div>
      </section>

      <section className="card p-5 sm:p-6 lg:col-span-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif-display text-2xl font-semibold">3 mėnesio fokusai</h3>
          <span
            className="px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 tabular-nums"
            style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
          >
            {visibleFocuses.length} / 3
          </span>
        </div>
        <ul className="space-y-2">
          {visibleFocuses.map((f) => {
            const isShared = f.scope === 'bendras';
            return (
              <li
                key={f.id}
                className="flex items-center gap-3 p-3 rounded-xl border transition-colors"
                style={{
                  backgroundColor: f.done ? (isShared ? 'var(--shared-soft)' : 'var(--accent-soft)') : 'var(--bg-elevated)',
                  borderColor: f.done ? 'var(--border-strong)' : 'var(--border)',
                  borderLeftWidth: '3px',
                  borderLeftColor: isShared ? 'var(--shared)' : 'var(--accent)',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    onUpdateMonth((m) => ({
                      ...m,
                      focuses: m.focuses.map((item) => (item.id === f.id ? { ...item, done: !item.done } : item)),
                    }))
                  }
                  className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: f.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'transparent',
                    borderColor: f.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'var(--border-strong)',
                    color: isShared ? 'var(--shared-contrast)' : 'var(--accent-contrast)',
                  }}
                >
                  {f.done && <Check className="w-3 h-3" />}
                </button>
                <span className={`flex-1 text-sm ${f.done ? 'line-through opacity-70' : ''}`}>{f.text}</span>
                <ScopeBadge scope={f.scope} />
                <button
                  type="button"
                  onClick={() => onUpdateMonth((m) => ({ ...m, focuses: m.focuses.filter((item) => item.id !== f.id) }))}
                  className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
                  style={{ color: 'var(--danger)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
        {visibleFocuses.length < 3 && (
          <form onSubmit={onAddMonthFocus} className="space-y-2">
            <input
              type="text"
              value={focusText}
              onChange={(e) => onChangeFocusText(e.target.value)}
              placeholder="Pridėti mėnesio fokusą..."
              className="input-field"
            />
            <div className="flex items-center justify-between gap-2">
              <ScopeSelector value={focusScope} onChange={onChangeFocusScope} compact />
              <button type="submit" disabled={!focusText.trim()} className="btn-primary shrink-0">
                <Plus className="w-4 h-4" />
                Pridėti
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
