import { useEffect, useMemo, useState } from 'react';
import { Check, CheckCheck, Film, MapPin, Minus, Plus, Search, ShoppingBag, StickyNote, Trash2 } from 'lucide-react';
import { AppData, PersonRole, SharedListCategory, ViewMode, VisibilityScope } from '../types';
import { createId } from '../lib/storage';
import { ScopeBadge, ScopeFilterTabs, ScopeSelector, useScopeLabels } from '../components/ScopeBadge';

function splitCommaItems(raw: string): string[] {
  return raw
    .split(/(?:,(?!\d)|(?<!\d),)|\n|;/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseSmartQuantity(raw: string): { title: string; quantity?: number; unit?: string } {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(vnt|kg|g|l|ml|pak|but|v\.|dėž)\.?$/i);
  if (!match || !match[1].trim()) return { title: trimmed };
  const qty = Number(match[2].replace(',', '.'));
  if (!Number.isFinite(qty) || qty <= 0) return { title: trimmed };
  return {
    title: match[1].trim(),
    quantity: Math.round(qty * 100) / 100,
    unit: match[3].toLowerCase().replace(/\.$/, ''),
  };
}

interface ListsSectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
}

const CATEGORIES: { id: SharedListCategory; label: string; icon: typeof ShoppingBag; placeholder: string }[] = [
  { id: 'pirkiniai', label: 'Pirkiniai', icon: ShoppingBag, placeholder: 'Pvz., Pienas 2vnt, Obuoliai 1.5kg, Duona...' },
  { id: 'keliones', label: 'Kelionės', icon: MapPin, placeholder: 'Pvz., Savaitgalis Nidoje...' },
  { id: 'filmai_knygos', label: 'Filmai ir knygos', icon: Film, placeholder: 'Filmo ar knygos pavadinimas...' },
  { id: 'pastabos', label: 'Pastabos', icon: StickyNote, placeholder: 'Pastabos pavadinimas...' },
];

export function ListsSection({ data, role, viewMode, onChangeViewMode, onUpdateData }: ListsSectionProps) {
  const scopeLabels = useScopeLabels();
  const [category, setCategory] = useState<SharedListCategory>('pirkiniai');
  const [search, setSearch] = useState('');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [scope, setScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  useEffect(() => {
    setScope(viewMode === 'musu' ? 'bendras' : 'as');
  }, [viewMode]);

  const catMeta = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.lists
      .filter((item) => {
        if (item.category !== category) return false;
        const allowed = viewMode === 'as' ? item.scope === 'as' && item.owner === role : (item.scope === 'as' && item.owner === role) || item.scope === 'bendras';
        if (!allowed) return false;
        if (!q) return true;
        return item.title.toLowerCase().includes(q) || item.details.toLowerCase().includes(q);
      })
      .sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : b.createdAt.localeCompare(a.createdAt)));
  }, [category, data.lists, role, viewMode, search]);

  const completedVisibleCount = useMemo(
    () => visibleItems.filter((item) => item.done).length,
    [visibleItems]
  );

  const pendingChunks = useMemo(() => {
    if (!title.trim()) return [];
    const chunks = category === 'pastabos' ? [title.trim()] : splitCommaItems(title);
    return chunks.map((chunk) => (category === 'pirkiniai' ? parseSmartQuantity(chunk) : { title: chunk }));
  }, [title, category]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingChunks.length === 0) return;
    const baseMs = Date.now();
    const sharedDetails = details.trim();
    const newItems = pendingChunks.map((parsed, idx) => ({
      id: createId(`lst${idx}`),
      category,
      title: parsed.title,
      details: sharedDetails,
      tag: '',
      done: false,
      quantity: parsed.quantity,
      unit: parsed.unit,
      scope,
      owner: role,
      createdAt: new Date(baseMs + (pendingChunks.length - idx)).toISOString(),
    }));
    onUpdateData((prev) => ({
      ...prev,
      lists: [...newItems, ...prev.lists],
    }));
    if (scope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setTitle('');
    setDetails('');
  };

  const handleStepQuantity = (itemId: string, delta: number) => {
    onUpdateData((prev) => ({
      ...prev,
      lists: prev.lists.map((l) => {
        if (l.id !== itemId) return l;
        const unit = l.unit || 'vnt';
        const step = unit === 'kg' || unit === 'l' ? 0.5 : unit === 'g' || unit === 'ml' ? 50 : 1;
        const current = l.quantity ?? 1;
        const next = Math.round((current + delta * step) * 100) / 100;
        if (next <= 0) return { ...l, quantity: undefined, unit: undefined };
        return { ...l, quantity: next, unit };
      }),
    }));
  };

  const handleClearCompleted = () => {
    const toRemove = new Set(visibleItems.filter((i) => i.done).map((i) => i.id));
    if (toRemove.size === 0) return;
    onUpdateData((prev) => ({
      ...prev,
      lists: prev.lists.filter((l) => !toRemove.has(l.id)),
    }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] font-semibold" style={{ color: viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)' }}>
            Kasdienė tvarka · {viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}
          </p>
          <h2 className="font-sans text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] mt-1">Mūsų sąrašai ir užrašai</h2>
        </div>
        <ScopeFilterTabs value={viewMode} onChange={onChangeViewMode} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          const count = data.lists.filter((l) => {
            if (l.category !== cat.id) return false;
            if (cat.id !== 'pastabos' && l.done) return false;
            return viewMode === 'as' ? l.scope === 'as' && l.owner === role : (l.scope === 'as' && l.owner === role) || l.scope === 'bendras';
          }).length;
          return (
            <button key={cat.id} type="button" onClick={() => setCategory(cat.id)} className="p-3.5 rounded-2xl border flex items-center justify-between gap-2 cursor-pointer text-left" style={{ backgroundColor: active ? 'var(--accent)' : 'var(--surface)', borderColor: active ? 'var(--accent)' : 'var(--border)', color: active ? 'var(--accent-contrast)' : 'var(--text)' }}>
              <span className="inline-flex items-center gap-2 font-semibold text-xs sm:text-sm truncate"><Icon className="w-4 h-4 shrink-0" />{cat.label}</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: active ? 'rgba(0,0,0,0.16)' : 'var(--surface-soft)' }}>{count}</span>
            </button>
          );
        })}
      </div>

      <section className="card p-5 space-y-3">
        <form onSubmit={handleAdd} className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={catMeta.placeholder} className="input-field flex-1" />
            <div className="flex items-center justify-between sm:justify-end gap-2">
              <ScopeSelector value={scope} onChange={setScope} compact />
              <button type="submit" disabled={pendingChunks.length === 0} className="btn-primary shrink-0">
                <Plus className="w-4 h-4" />
                {pendingChunks.length > 1 ? `Pridėti (${pendingChunks.length})` : 'Pridėti'}
              </button>
            </div>
          </div>
          {pendingChunks.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] animate-fade-in" style={{ color: 'var(--text-muted)' }}>
              <span>Bus sukurta atskirų punktų ({pendingChunks.length}):</span>
              {pendingChunks.map((p, idx) => (
                <span
                  key={`${p.title}-${idx}`}
                  className="px-2 py-0.5 rounded-lg border font-medium"
                  style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--text)' }}
                >
                  {p.title}
                  {typeof p.quantity === 'number' ? ` · ${p.quantity} ${p.unit || 'vnt'}` : ''}
                </span>
              ))}
            </div>
          )}
          <div className="flex flex-col sm:flex-row gap-2">
            <input type="text" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Pastaba arba aprašymas (nebūtina)..." className="input-field text-sm flex-1" />
            <div className="relative sm:w-52">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-subtle)' }} />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ieškoti..." className="input-field !pl-8 text-xs" />
            </div>
          </div>
          {category === 'pirkiniai' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <p className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                Patarimas: atskirkite prekes <strong>kableliu</strong> (pvz. <strong>„Pienas 2vnt, Obuoliai 1,5kg, Duona“</strong>) — kiekviena atsiras kaip atskiras punktas.
              </p>
              {completedVisibleCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearCompleted}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-semibold cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  <CheckCheck className="w-3.5 h-3.5" style={{ color: 'var(--rest)' }} />
                  Išvalyti nupirktus ({completedVisibleCount})
                </button>
              )}
            </div>
          )}
          {category !== 'pirkiniai' && category !== 'pastabos' && completedVisibleCount > 0 && (
            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={handleClearCompleted}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-semibold cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              >
                <CheckCheck className="w-3.5 h-3.5" style={{ color: 'var(--rest)' }} />
                Išvalyti atliktus ({completedVisibleCount})
              </button>
            </div>
          )}
        </form>
      </section>

      <ul className="space-y-2.5">
        {visibleItems.map((item) => {
          const isShared = item.scope === 'bendras';
          return (
            <li
              key={item.id}
              className="card p-4 flex items-start gap-3.5"
              style={{
                opacity: item.done ? 0.7 : 1,
                borderLeftWidth: '3px',
                borderLeftColor: isShared ? 'var(--shared)' : 'var(--accent)',
              }}
            >
              {category !== 'pastabos' && (
                <button
                  type="button"
                  onClick={() => onUpdateData((prev) => ({ ...prev, lists: prev.lists.map((l) => (l.id === item.id ? { ...l, done: !l.done } : l)) }))}
                  className="w-6 h-6 sm:w-5 sm:h-5 mt-0.5 rounded-lg sm:rounded-md border flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
                  style={{
                    backgroundColor: item.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'transparent',
                    borderColor: item.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'var(--border-strong)',
                    color: isShared ? 'var(--shared-contrast)' : 'var(--accent-contrast)',
                  }}
                >
                  {item.done && <Check className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
                </button>
              )}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-[15px] sm:text-sm font-semibold ${item.done ? 'line-through' : ''}`}>{item.title}</p>
                  {typeof item.quantity === 'number' && (
                    <span
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg border text-xs sm:text-[11px] font-semibold tabular-nums"
                      style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--text)' }}
                    >
                      <button
                        type="button"
                        onClick={() => handleStepQuantity(item.id, -1)}
                        className="p-1.5 sm:p-0.5 rounded hover:bg-[var(--surface-hover)] active:scale-90 cursor-pointer"
                        aria-label="Sumažinti kiekį"
                      >
                        <Minus className="w-3 h-3 sm:w-2.5 sm:h-2.5" />
                      </button>
                      <span className="px-0.5">{item.quantity} {item.unit || 'vnt'}</span>
                      <button
                        type="button"
                        onClick={() => handleStepQuantity(item.id, 1)}
                        className="p-1.5 sm:p-0.5 rounded hover:bg-[var(--surface-hover)] active:scale-90 cursor-pointer"
                        aria-label="Padidinti kiekį"
                      >
                        <Plus className="w-3 h-3 sm:w-2.5 sm:h-2.5" />
                      </button>
                    </span>
                  )}
                  <ScopeBadge scope={item.scope} />
                </div>
                {item.details && <p className="text-xs whitespace-pre-line" style={{ color: 'var(--text-muted)' }}>{item.details}</p>}
              </div>
              {category === 'pirkiniai' && typeof item.quantity !== 'number' && !item.done && (
                <button
                  type="button"
                  onClick={() => handleStepQuantity(item.id, 0)}
                  className="px-2 py-1 rounded-lg border text-[11px] opacity-65 hover:opacity-100 cursor-pointer shrink-0 transition-opacity"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  title="Pridėti kiekį (1 vnt)"
                >
                  + kiekis
                </button>
              )}
              <button type="button" onClick={() => onUpdateData((prev) => ({ ...prev, lists: prev.lists.filter((l) => l.id !== item.id) }))} className="p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer" style={{ color: 'var(--danger)' }}>
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
