import { useEffect, useMemo, useState } from 'react';
import { Check, Film, MapPin, Plus, Search, ShoppingBag, StickyNote, Trash2 } from 'lucide-react';
import { AppData, PersonRole, SharedListCategory, ViewMode, VisibilityScope } from '../types';
import { createId } from '../lib/storage';
import { ScopeBadge, ScopeFilterTabs, ScopeSelector, useScopeLabels } from '../components/ScopeBadge';

interface ListsSectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
}

const CATEGORIES: { id: SharedListCategory; label: string; icon: typeof ShoppingBag; placeholder: string }[] = [
  { id: 'pirkiniai', label: 'Pirkiniai', icon: ShoppingBag, placeholder: 'Pvz., Šviežia duona, žolelių arbata...' },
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

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onUpdateData((prev) => ({
      ...prev,
      lists: [{ id: createId('lst'), category, title: title.trim(), details: details.trim(), tag: '', done: false, scope, owner: role, createdAt: new Date().toISOString() }, ...prev.lists],
    }));
    if (scope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setTitle(''); setDetails('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] font-semibold" style={{ color: viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)' }}>
            Kasdienė tvarka · {viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}
          </p>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold mt-1">Mūsų sąrašai ir užrašai</h2>
        </div>
        <ScopeFilterTabs value={viewMode} onChange={onChangeViewMode} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          const count = data.lists.filter((l) => {
            if (l.category !== cat.id) return false;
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
              <button type="submit" disabled={!title.trim()} className="btn-primary shrink-0"><Plus className="w-4 h-4" />Pridėti</button>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input type="text" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Pastaba arba aprašymas (nebūtina)..." className="input-field text-sm flex-1" />
            <div className="relative sm:w-52">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-subtle)' }} />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ieškoti..." className="input-field !pl-8 text-xs" />
            </div>
          </div>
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
                  className="w-5 h-5 mt-0.5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer"
                  style={{
                    backgroundColor: item.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'transparent',
                    borderColor: item.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'var(--border-strong)',
                    color: isShared ? 'var(--shared-contrast)' : 'var(--accent-contrast)',
                  }}
                >
                  {item.done && <Check className="w-3.5 h-3.5" />}
                </button>
              )}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-sm font-semibold ${item.done ? 'line-through' : ''}`}>{item.title}</p>
                  <ScopeBadge scope={item.scope} />
                </div>
                {item.details && <p className="text-xs whitespace-pre-line" style={{ color: 'var(--text-muted)' }}>{item.details}</p>}
              </div>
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
