import { createContext, ReactNode, useContext } from 'react';
import { User, Users } from 'lucide-react';
import { VisibilityScope } from '../types';

const ScopeLabelsContext = createContext<Record<VisibilityScope, string>>({
  as: 'Aš',
  bendras: 'Mūsų',
});

export function ScopeLabelsProvider({
  value,
  children,
}: {
  value: Record<VisibilityScope, string>;
  children: ReactNode;
}) {
  return <ScopeLabelsContext.Provider value={value}>{children}</ScopeLabelsContext.Provider>;
}

export function useScopeLabels(): Record<VisibilityScope, string> {
  return useContext(ScopeLabelsContext);
}

export function ScopeBadge({ scope }: { scope: VisibilityScope }) {
  const labels = useScopeLabels();
  const isShared = scope === 'bendras';
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-snug whitespace-nowrap"
      style={{
        backgroundColor: isShared ? 'var(--shared-soft)' : 'var(--accent-soft)',
        color: isShared ? 'var(--shared)' : 'var(--accent)',
      }}
    >
      {isShared ? <Users className="w-3 h-3" /> : <User className="w-3 h-3" />}
      {isShared ? labels.bendras : labels.as}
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
  const labels = useScopeLabels();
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
        {labels.as}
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
        {labels.bendras}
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
  const labels = useScopeLabels();
  const options: { id: ScopeFilter; label: string }[] = [
    { id: 'visi', label: 'Visi' },
    { id: 'as', label: labels.as },
    { id: 'bendras', label: labels.bendras },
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
