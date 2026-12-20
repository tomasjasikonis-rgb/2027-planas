import { User, Users } from 'lucide-react';
import { VisibilityScope } from '../types';

export function ScopeBadge({ scope }: { scope: VisibilityScope }) {
  const isShared = scope === 'bendras';
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
      style={{
        backgroundColor: isShared ? 'var(--shared-soft)' : 'var(--accent-soft)',
        color: isShared ? 'var(--shared)' : 'var(--accent)',
      }}
    >
      {isShared ? <Users className="w-3 h-3" /> : <User className="w-3 h-3" />}
      {isShared ? 'Bendras' : 'Tik aš'}
    </span>
  );
}

export function ScopeSelector({
  value,
  onChange,
  compact = false,
}: {
  value: VisibilityScope;
  onChange: (scope: VisibilityScope) => void;
  compact?: boolean;
}) {
  return (
    <div
      className="inline-flex rounded-xl p-0.5 border"
      style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
      role="group"
      aria-label="Matomumo pasirinkimas"
    >
      <button
        type="button"
        onClick={() => onChange('as')}
        className={`inline-flex items-center gap-1.5 rounded-[0.65rem] font-medium transition-colors cursor-pointer ${
          compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs sm:text-sm'
        }`}
        style={{
          backgroundColor: value === 'as' ? 'var(--accent)' : 'transparent',
          color: value === 'as' ? 'var(--accent-contrast)' : 'var(--text-muted)',
        }}
      >
        <User className="w-3.5 h-3.5" />
        Tik aš
      </button>
      <button
        type="button"
        onClick={() => onChange('bendras')}
        className={`inline-flex items-center gap-1.5 rounded-[0.65rem] font-medium transition-colors cursor-pointer ${
          compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs sm:text-sm'
        }`}
        style={{
          backgroundColor: value === 'bendras' ? 'var(--shared)' : 'transparent',
          color: value === 'bendras' ? '#0e131f' : 'var(--text-muted)',
        }}
      >
        <Users className="w-3.5 h-3.5" />
        Bendras
      </button>
    </div>
  );
}

export type ScopeFilter = 'visi' | 'as' | 'bendras';

export function ScopeFilterTabs({
  value,
  onChange,
}: {
  value: ScopeFilter;
  onChange: (next: ScopeFilter) => void;
}) {
  const options: { id: ScopeFilter; label: string }[] = [
    { id: 'visi', label: 'Visi' },
    { id: 'as', label: 'Tik aš' },
    { id: 'bendras', label: 'Bendras' },
  ];
  return (
    <div
      className="inline-flex rounded-xl p-1 border shrink-0"
      style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
      role="tablist"
      aria-label="Filtras pagal priklausomybę"
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer"
            style={{
              backgroundColor: active ? 'var(--surface)' : 'transparent',
              color: active ? 'var(--text)' : 'var(--text-muted)',
              boxShadow: active ? '0 2px 8px rgba(0,0,0,0.12)' : 'none',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
