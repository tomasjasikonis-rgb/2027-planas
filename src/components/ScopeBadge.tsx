import { createContext, ReactNode, useContext } from 'react';
import { User, Users } from 'lucide-react';
import { ViewMode, VisibilityScope } from '../types';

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
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-snug whitespace-nowrap border"
      style={{
        backgroundColor: isShared ? 'var(--shared-soft)' : 'var(--accent-soft)',
        borderColor: isShared
          ? 'color-mix(in srgb, var(--shared) 36%, transparent)'
          : 'color-mix(in srgb, var(--accent) 36%, transparent)',
        color: isShared ? 'var(--shared)' : 'var(--accent)',
      }}
    >
      {isShared ? <Users className="w-3 h-3 shrink-0" /> : <User className="w-3 h-3 shrink-0" />}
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
        className={`inline-flex items-center gap-1.5 rounded-[0.65rem] font-semibold transition-[background-color] duration-150 cursor-pointer ${
          compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs sm:text-sm'
        }`}
        style={{
          backgroundColor: value === 'as' ? 'var(--accent)' : 'transparent',
          color: value === 'as' ? 'var(--accent-contrast)' : 'var(--text-muted)',
        }}
      >
        <User className="w-3.5 h-3.5 shrink-0" />
        {labels.as}
      </button>
      <button
        type="button"
        onClick={() => onChange('bendras')}
        className={`inline-flex items-center gap-1.5 rounded-[0.65rem] font-semibold transition-[background-color] duration-150 cursor-pointer ${
          compact ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-xs sm:text-sm'
        }`}
        style={{
          backgroundColor: value === 'bendras' ? 'var(--shared)' : 'transparent',
          color: value === 'bendras' ? 'var(--shared-contrast)' : 'var(--text-muted)',
        }}
      >
        <Users className="w-3.5 h-3.5 shrink-0" />
        {labels.bendras}
      </button>
    </div>
  );
}

export type ScopeFilter = ViewMode;

export function ScopeFilterTabs({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (next: ViewMode) => void;
}) {
  const labels = useScopeLabels();
  return (
    <div
      className="inline-flex rounded-xl p-1 border shrink-0 gap-1"
      style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
      role="tablist"
      aria-label="Rodinio pasirinkimas: Aš arba Mūsų"
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === 'as'}
        onClick={() => onChange('as')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-[background-color,box-shadow] duration-150 cursor-pointer"
        style={{
          backgroundColor: value === 'as' ? 'var(--accent)' : 'transparent',
          color: value === 'as' ? 'var(--accent-contrast)' : 'var(--text-muted)',
          boxShadow: value === 'as' ? '0 0 14px -4px var(--accent-glow)' : 'none',
        }}
      >
        <User className="w-3.5 h-3.5 shrink-0" />
        {labels.as}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={value === 'musu'}
        onClick={() => onChange('musu')}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-[background-color,box-shadow] duration-150 cursor-pointer"
        style={{
          backgroundColor: value === 'musu' ? 'var(--shared)' : 'transparent',
          color: value === 'musu' ? 'var(--shared-contrast)' : 'var(--text-muted)',
          boxShadow: value === 'musu' ? '0 0 14px -4px var(--shared-glow)' : 'none',
        }}
      >
        <Users className="w-3.5 h-3.5 shrink-0" />
        {labels.bendras}
      </button>
    </div>
  );
}
