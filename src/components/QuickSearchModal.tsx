import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CalendarDays,
  Columns3,
  ListChecks,
  Mountain,
  Quote,
  Search,
  Target,
  X,
} from 'lucide-react';
import { AppData, NavSection, PersonRole, ViewMode, VisibilityScope } from '../types';
import { formatShortLithuanianDate, MONTHS_LT } from '../lib/dates2027';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { ScopeBadge } from './ScopeBadge';

export interface SearchJumpTarget {
  section: NavSection;
  dateKey?: string;
  weekKey?: string;
  month?: number;
}

interface SearchHit {
  id: string;
  title: string;
  subtitle: string;
  categoryLabel: string;
  scope: VisibilityScope;
  icon: typeof Target;
  target: SearchJumpTarget;
}

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onJump: (target: SearchJumpTarget) => void;
}

const LIST_CATEGORY_NAMES: Record<string, string> = {
  pirkiniai: 'Pirkiniai',
  keliones: 'Kelionės',
  filmai_knygos: 'Filmai ir knygos',
  pastabos: 'Pastabos',
};

function normalizeLt(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function QuickSearchModal({ open, onClose, data, role, viewMode, onJump }: QuickSearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useMobileBackClose(open, onClose);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  const isVisible = (scope: VisibilityScope, owner: PersonRole) =>
    viewMode === 'as' ? scope === 'as' && owner === role : (scope === 'as' && owner === role) || scope === 'bendras';

  const hits = useMemo<SearchHit[]>(() => {
    const q = normalizeLt(query.trim());
    if (!q) return [];
    const matches = (text?: string) => Boolean(text && normalizeLt(text).includes(q));
    const results: SearchHit[] = [];

    // 1. Dienų užduotys ir fokusai (365 dienos)
    const dayKeys = Object.keys(data.days).sort((a, b) => b.localeCompare(a));
    for (const dateKey of dayKeys) {
      const rec = data.days[dateKey];
      if (!rec) continue;
      for (const task of rec.tasks ?? []) {
        if (!isVisible(task.scope, task.owner)) continue;
        if (matches(task.text)) {
          results.push({
            id: `tsk-${dateKey}-${task.id}`,
            title: task.text,
            subtitle: `${formatShortLithuanianDate(dateKey)}${task.done ? ' · Atlikta' : ''}`,
            categoryLabel: 'Šiandiena',
            scope: task.scope,
            icon: Target,
            target: { section: 'siandiena', dateKey },
          });
        }
      }
      const personLog = rec.byPerson?.[role];
      for (const f of personLog?.focuses ?? []) {
        if (matches(f.text)) {
          results.push({
            id: `foc-${dateKey}-${f.id}`,
            title: f.text,
            subtitle: `Dienos fokusas · ${formatShortLithuanianDate(dateKey)}`,
            categoryLabel: 'Šiandiena',
            scope: 'as',
            icon: Target,
            target: { section: 'siandiena', dateKey },
          });
        }
      }
      if (results.length >= 60) break;
    }

    // 2. Savaitės planas
    for (const item of data.weeklyItems ?? []) {
      if (!isVisible(item.scope, item.owner)) continue;
      if (matches(item.title) || matches(item.timeHint)) {
        results.push({
          id: `wk-${item.id}`,
          title: item.title,
          subtitle: `${item.weekKey}${item.timeHint ? ` · ${item.timeHint}` : ''}`,
          categoryLabel: 'Savaitės planas',
          scope: item.scope,
          icon: Columns3,
          target: { section: 'savaite', weekKey: item.weekKey },
        });
      }
    }

    // 3. Mėnesio vaizdai (fokusai, intencijos, vizijos)
    for (let m = 1; m <= 12; m++) {
      const mp = data.months[m];
      if (!mp) continue;
      const personalInt = mp.intentionByPerson?.[role] ?? '';
      if (matches(personalInt)) {
        results.push({
          id: `mint-as-${m}`,
          title: personalInt,
          subtitle: `${MONTHS_LT[m - 1]} · Mėnesio intencija`,
          categoryLabel: 'Mėnesio vaizdai',
          scope: 'as',
          icon: CalendarDays,
          target: { section: 'menesiai', month: m },
        });
      }
      if (viewMode === 'musu' && matches(mp.sharedIntention)) {
        results.push({
          id: `mint-sh-${m}`,
          title: mp.sharedIntention,
          subtitle: `${MONTHS_LT[m - 1]} · Bendra intencija`,
          categoryLabel: 'Mėnesio vaizdai',
          scope: 'bendras',
          icon: CalendarDays,
          target: { section: 'menesiai', month: m },
        });
      }
      for (const mf of mp.focuses ?? []) {
        if (!isVisible(mf.scope, mf.owner)) continue;
        if (matches(mf.text)) {
          results.push({
            id: `mf-${m}-${mf.id}`,
            title: mf.text,
            subtitle: `${MONTHS_LT[m - 1]} · Mėnesio fokusas`,
            categoryLabel: 'Mėnesio vaizdai',
            scope: mf.scope,
            icon: CalendarDays,
            target: { section: 'menesiai', month: m },
          });
        }
      }
      for (const ph of mp.photos ?? []) {
        if (!isVisible(ph.scope, ph.owner)) continue;
        if (matches(ph.caption)) {
          results.push({
            id: `mph-${m}-${ph.id}`,
            title: ph.caption,
            subtitle: `${MONTHS_LT[m - 1]} · Vizijų lenta`,
            categoryLabel: 'Mėnesio vaizdai',
            scope: ph.scope,
            icon: CalendarDays,
            target: { section: 'menesiai', month: m },
          });
        }
      }
    }

    // 4. Metų įvykiai ir kalnas
    for (const ev of data.yearEvents ?? []) {
      if (!isVisible(ev.scope, ev.owner)) continue;
      if (matches(ev.title)) {
        results.push({
          id: `yev-${ev.id}`,
          title: ev.title,
          subtitle: `${formatShortLithuanianDate(ev.startDate)} – ${formatShortLithuanianDate(ev.endDate)}`,
          categoryLabel: 'Metų kalnas',
          scope: ev.scope,
          icon: Mountain,
          target: { section: 'metai' },
        });
      }
    }

    const personalMountain = data.mountain.personalByPerson?.[role];
    const mountainEntries: { plan: typeof personalMountain; scope: VisibilityScope }[] = [
      { plan: personalMountain, scope: 'as' },
      ...(viewMode === 'musu' ? [{ plan: data.mountain.shared, scope: 'bendras' as const }] : []),
    ];
    for (const { plan, scope } of mountainEntries) {
      if (!plan) continue;
      if (matches(plan.summitTitle) || matches(plan.summitNote)) {
        results.push({
          id: `mt-sum-${scope}`,
          title: plan.summitTitle,
          subtitle: '2027 m. viršūnės tikslas',
          categoryLabel: 'Metų kalnas',
          scope,
          icon: Mountain,
          target: { section: 'metai' },
        });
      }
      for (const camp of plan.camps) {
        for (const ms of camp.milestones) {
          if (matches(ms.text)) {
            results.push({
              id: `mt-ms-${scope}-${ms.id}`,
              title: ms.text,
              subtitle: `Q${camp.quarter} · ${camp.campName}`,
              categoryLabel: 'Metų kalnas',
              scope,
              icon: Mountain,
              target: { section: 'metai' },
            });
          }
        }
      }
    }

    // 5. Sąrašai (pirkiniai, kelionės, filmai/knygos, pastabos)
    for (const item of data.lists ?? []) {
      if (!isVisible(item.scope, item.owner)) continue;
      if (matches(item.title) || matches(item.details)) {
        results.push({
          id: `lst-${item.id}`,
          title: item.quantity ? `${item.title} (${item.quantity} ${item.unit || 'vnt'})` : item.title,
          subtitle: `${LIST_CATEGORY_NAMES[item.category] ?? item.category}${item.details ? ` · ${item.details}` : ''}`,
          categoryLabel: 'Mūsų sąrašai',
          scope: item.scope,
          icon: ListChecks,
          target: { section: 'sarasai' },
        });
      }
    }

    // 6. Dienoraštis
    for (const j of data.journal ?? []) {
      if (!isVisible(j.scope, j.owner)) continue;
      if (matches(j.title) || matches(j.content)) {
        results.push({
          id: `jrn-${j.id}`,
          title: j.title || 'Dienoraščio įrašas',
          subtitle: formatShortLithuanianDate(j.date),
          categoryLabel: 'Savęs atradimas',
          scope: j.scope,
          icon: BookOpen,
          target: { section: 'atradimas' },
        });
      }
    }

    // 7. Citatos ir mintys
    for (const qt of data.customQuotes ?? []) {
      if (!isVisible(qt.scope, qt.owner)) continue;
      if (matches(qt.text) || matches(qt.author)) {
        results.push({
          id: `qt-${qt.id}`,
          title: qt.text,
          subtitle: qt.author ? `Citata · ${qt.author}` : 'Mano mintis',
          categoryLabel: 'Šiandiena',
          scope: qt.scope,
          icon: Quote,
          target: { section: 'siandiena' },
        });
      }
    }

    return results.slice(0, 30);
  }, [query, data, role, viewMode]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowDown' && hits.length > 0) {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % hits.length);
      } else if (e.key === 'ArrowUp' && hits.length > 0) {
        e.preventDefault();
        setActiveIdx((i) => (i - 1 + hits.length) % hits.length);
      } else if (e.key === 'Enter' && hits[activeIdx]) {
        e.preventDefault();
        onJump(hits[activeIdx].target);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, hits, activeIdx, onClose, onJump]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-start justify-center p-4 sm:pt-[10vh]"
      style={{ backgroundColor: 'rgba(5, 7, 12, 0.72)', backdropFilter: 'blur(8px)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Greita paieška per 2027 metus"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-2xl overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b" style={{ borderColor: 'var(--border)' }}>
          <Search className="w-4.5 h-4.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ieškoti per visas 365 dienas, savaitę, mėnesius, sąrašus, mintis..."
            className="flex-1 bg-transparent outline-none text-sm sm:text-base"
            style={{ color: 'var(--text)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-lg cursor-pointer hover:bg-[var(--surface-hover)]"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Išvalyti paiešką"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded-md border text-[11px] font-semibold cursor-pointer"
            style={{ borderColor: 'var(--border)', color: 'var(--text-subtle)' }}
          >
            Esc
          </button>
        </div>

        <div className="max-h-[60dvh] overflow-y-auto p-2.5 space-y-1">
          {!query.trim() ? (
            <div className="px-3 py-8 text-center space-y-3">
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                Įveskite bet kurį žodį — ieškome visoje jūsų 2027 m. erdvėje.
              </p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {['finansų', 'kelionė', 'knyg', 'savaitgal', 'kava'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuery(sample)}
                    className="px-2.5 py-1 rounded-xl border text-xs cursor-pointer hover:bg-[var(--surface-hover)] transition-colors"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          ) : hits.length === 0 ? (
            <div className="px-3 py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Nieko nerasta pagal „<strong>{query.trim()}</strong>“.
            </div>
          ) : (
            hits.map((hit, idx) => {
              const Icon = hit.icon;
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={hit.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onJump(hit.target);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left cursor-pointer transition-colors"
                  style={{
                    backgroundColor: isSelected ? 'var(--surface-hover)' : 'transparent',
                  }}
                >
                  <span
                    className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: hit.scope === 'bendras' ? 'var(--shared-soft)' : 'var(--accent-soft)',
                      borderColor: 'var(--border)',
                      color: hit.scope === 'bendras' ? 'var(--shared)' : 'var(--accent)',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{hit.title}</p>
                      <ScopeBadge scope={hit.scope} />
                    </div>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {hit.categoryLabel} · {hit.subtitle}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div
          className="px-4 py-2 border-t flex items-center justify-between text-[11px]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-subtle)' }}
        >
          <span>↑ ↓ naršyti · Enter atverti · Esc uždaryti</span>
          <span>⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
