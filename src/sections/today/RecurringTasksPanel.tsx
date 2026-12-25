import { useState } from 'react';
import { Bell, ChevronDown, ChevronUp, Pause, Play, Repeat, Trash2 } from 'lucide-react';
import { RecurringTaskRule } from '../../types';
import { formatRecurrenceLabel } from '../../lib/recurringTasks';

interface RecurringTasksPanelProps {
  rules: RecurringTaskRule[];
  scopeLabels: { as: string; bendras: string };
  onToggleActive: (ruleId: string) => void;
  onDeleteRule: (ruleId: string) => void;
  defaultOpen?: boolean;
}

export function RecurringTasksPanel({
  rules,
  scopeLabels,
  onToggleActive,
  onDeleteRule,
  defaultOpen = false,
}: RecurringTasksPanelProps) {
  const [open, setOpen] = useState(defaultOpen);

  if (rules.length === 0) return null;

  const activeCount = rules.filter((r) => r.active).length;

  return (
    <div
      className="p-3 rounded-2xl border space-y-2"
      style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
          <Repeat className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
          Pasikartojančios užduotys ({activeCount}/{rules.length})
        </span>
        {open ? (
          <ChevronUp className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
        ) : (
          <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
        )}
      </button>

      {open && (
        <div className="space-y-1.5 pt-1 animate-fade-in">
          {rules.map((rule) => {
            const isShared = rule.scope === 'bendras';
            return (
              <div
                key={rule.id}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-xs"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border)',
                  opacity: rule.active ? 1 : 0.6,
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold uppercase tracking-wide"
                      style={{
                        backgroundColor: isShared ? 'var(--shared-soft)' : 'var(--accent-soft)',
                        borderColor: isShared
                          ? 'color-mix(in srgb, var(--shared) 45%, transparent)'
                          : 'color-mix(in srgb, var(--accent) 45%, transparent)',
                        color: isShared ? 'var(--shared)' : 'var(--accent)',
                      }}
                    >
                      {isShared ? scopeLabels.bendras : scopeLabels.as}
                    </span>
                    <span className={`font-medium truncate ${!rule.active ? 'line-through' : ''}`}>
                      {rule.text}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                    <span>{formatRecurrenceLabel(rule)}</span>
                    {rule.reminderTime && (
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Bell className="w-2.5 h-2.5" />
                        {rule.reminderTime}
                      </span>
                    )}
                    {!rule.active && <span>· Pristabdyta</span>}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleActive(rule.id)}
                    className="p-1.5 rounded-lg border cursor-pointer hover:bg-[var(--surface-hover)]"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                    title={rule.active ? 'Pristabdyti kartojimą' : 'Atnaujinti kartojimą'}
                    aria-label={rule.active ? 'Pristabdyti kartojimą' : 'Atnaujinti kartojimą'}
                  >
                    {rule.active ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRule(rule.id)}
                    className="p-1.5 rounded-lg border cursor-pointer hover:bg-[var(--danger-soft)]"
                    style={{ borderColor: 'var(--border)', color: 'var(--danger)' }}
                    title="Ištrinti pasikartojančią taisyklę"
                    aria-label="Ištrinti pasikartojančią taisyklę"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
