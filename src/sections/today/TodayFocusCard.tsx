import React from 'react';
import { Check, Minus, Plus, Trash2 } from 'lucide-react';
import { PersonDayLog } from '../../types';

interface TodayFocusCardProps {
  wrapperProps: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };
  editToolbar: React.ReactNode;
  headerButton: React.ReactNode;
  collapsed: boolean;
  onToggleCollapse: () => void;
  focuses: PersonDayLog['focuses'];
  focusFormOpen: boolean;
  focusInput: string;
  onSetFocusFormOpen: (open: boolean) => void;
  onChangeFocusInput: (val: string) => void;
  onAddFocus: (e: React.FormEvent) => void;
  onToggleFocus: (focusId: string) => void;
  onDeleteFocus: (focusId: string) => void;
}

export function TodayFocusCard({
  wrapperProps,
  editToolbar,
  headerButton,
  collapsed,
  onToggleCollapse,
  focuses,
  focusFormOpen,
  focusInput,
  onSetFocusFormOpen,
  onChangeFocusInput,
  onAddFocus,
  onToggleFocus,
  onDeleteFocus,
}: TodayFocusCardProps) {
  return (
    <section {...wrapperProps}>
      {editToolbar}
      <div className="flex items-center justify-between gap-2">
        {headerButton}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {focuses.filter((f) => f.done).length}/{Math.max(3, focuses.length)}
          </span>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            {collapsed ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="space-y-2">
          {focuses.map((focus, idx) => (
            <div
              key={focus.id}
              className="group flex items-center gap-2.5 py-1.5 px-2 rounded-xl hover:bg-[var(--surface-hover)] transition-colors"
            >
              <button
                type="button"
                onClick={() => onToggleFocus(focus.id)}
                className="flex-1 flex items-center gap-2 text-left text-xs sm:text-sm cursor-pointer min-w-0"
              >
                <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color: 'var(--text-subtle)' }}>
                  {idx + 1}.
                </span>
                <span className={`truncate ${focus.done ? 'line-through opacity-55' : 'font-medium'}`}>{focus.text}</span>
              </button>
              {focus.done && <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--rest)' }} />}
              <button
                type="button"
                onClick={() => onDeleteFocus(focus.id)}
                className="opacity-0 group-hover:opacity-75 hover:!opacity-100 p-1 cursor-pointer transition-opacity shrink-0"
                style={{ color: 'var(--danger)' }}
                aria-label="Pašalinti fokusą"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {focuses.length < 3 &&
            (focusFormOpen ? (
              <form onSubmit={onAddFocus} className="flex gap-2 pt-1 animate-fade-in">
                <input
                  type="text"
                  value={focusInput}
                  onChange={(e) => onChangeFocusInput(e.target.value)}
                  placeholder="Svarbiausias dienos žingsnis..."
                  className="input-field !py-1.5 text-xs"
                  autoFocus
                />
                <button type="submit" disabled={!focusInput.trim()} className="btn-primary !py-1.5 !px-3 text-xs shrink-0">
                  Pridėti
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => onSetFocusFormOpen(true)}
                className="w-full text-left px-2 py-1 text-xs cursor-pointer transition-colors hover:text-[var(--text)]"
                style={{ color: 'var(--text-subtle)' }}
              >
                + Pridėti dienos fokusą...
              </button>
            ))}
        </div>
      )}
    </section>
  );
}
