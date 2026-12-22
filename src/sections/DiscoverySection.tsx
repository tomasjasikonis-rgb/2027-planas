import { useEffect, useMemo, useState } from 'react';
import { Activity, BookOpen, CalendarHeart, Compass, Heart, Plus, Save, Trash2, Zap } from 'lucide-react';
import { AppData, LifeAreaId, MonthRetrospective, PersonRole, ViewMode, VisibilityScope } from '../types';
import { formatLithuanianDate, formatShortLithuanianDate, getDefault2027Today, MONTHS_LT, parseDateKey } from '../lib/dates2027';
import { LIFE_AREAS } from '../lib/demoData';
import { computeMoodEnergyInsights } from '../lib/rhythm';
import { createId } from '../lib/storage';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { ScopeBadge, ScopeSelector, useScopeLabels } from '../components/ScopeBadge';

interface DiscoverySectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  referenceDate: string;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleIndex: number, total: number) {
  const angle = (Math.PI * 2 * angleIndex) / total - Math.PI / 2;
  return { x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) };
}

export function DiscoverySection({ data, role, viewMode, onChangeViewMode, referenceDate, onUpdateData }: DiscoverySectionProps) {
  const scopeLabels = useScopeLabels();
  const [activeTab, setActiveTab] = useState<'ratas' | 'izvalgos' | 'dienorastis' | 'retrospektyva'>('ratas');
  const wheelState = data.lifeWheelByPerson[role];
  const [compareSnapshotId, setCompareSnapshotId] = useState<string>(wheelState.snapshots[0]?.id ?? '');
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [journalFormOpen, setJournalFormOpen] = useState(false);
  const [jTitle, setJTitle] = useState('');
  const [jContent, setJContent] = useState('');
  const [jScope, setJScope] = useState<VisibilityScope>('as');
  const [retroMonth, setRetroMonth] = useState<number>(parseDateKey(referenceDate).month);

  useMobileBackClose(journalFormOpen, () => setJournalFormOpen(false));

  useEffect(() => {
    if (!journalFormOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setJournalFormOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [journalFormOpen]);

  const insights = useMemo(() => computeMoodEnergyInsights(data, referenceDate, role, 30), [data, referenceDate, role]);
  const avgWheelScore = (LIFE_AREAS.reduce((s, a) => s + (wheelState.current[a.id] ?? 5), 0) / LIFE_AREAS.length).toFixed(1);
  const compareSnapshot = wheelState.snapshots.find((s) => s.id === compareSnapshotId) ?? null;

  const updateWheelScore = (area: LifeAreaId, score: number) => {
    onUpdateData((prev) => ({
      ...prev,
      lifeWheelByPerson: { ...prev.lifeWheelByPerson, [role]: { ...prev.lifeWheelByPerson[role], current: { ...prev.lifeWheelByPerson[role].current, [area]: score } } },
    }));
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const snap = { id: createId('lw'), label: snapshotLabel.trim() || formatShortLithuanianDate(referenceDate), date: referenceDate, scores: { ...wheelState.current } };
    onUpdateData((prev) => ({
      ...prev,
      lifeWheelByPerson: { ...prev.lifeWheelByPerson, [role]: { ...prev.lifeWheelByPerson[role], snapshots: [snap, ...prev.lifeWheelByPerson[role].snapshots] } },
    }));
    setSnapshotLabel('');
    setCompareSnapshotId(snap.id);
  };

  const visibleJournal = data.journal
    .filter((j) => (viewMode === 'as' ? j.scope === 'as' && j.owner === role : (j.scope === 'as' && j.owner === role) || j.scope === 'bendras'))
    .sort((a, b) => b.date.localeCompare(a.date));
  const currentRetro = data.months[retroMonth].retrospectiveByPerson[role];
  const updateRetro = (field: keyof MonthRetrospective, value: string) => {
    onUpdateData((prev) => ({
      ...prev,
      months: { ...prev.months, [retroMonth]: { ...prev.months[retroMonth], retrospectiveByPerson: { ...prev.months[retroMonth].retrospectiveByPerson, [role]: { ...prev.months[retroMonth].retrospectiveByPerson[role], [field]: value } } } },
    }));
  };

  const cx = 210; const cy = 200; const maxR = 136;
  const currentPoints = LIFE_AREAS.map((a, i) => { const p = polarToCartesian(cx, cy, ((wheelState.current[a.id] ?? 5) / 10) * maxR, i, LIFE_AREAS.length); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' ');
  const comparePoints = compareSnapshot ? LIFE_AREAS.map((a, i) => { const p = polarToCartesian(cx, cy, ((compareSnapshot.scores[a.id] ?? 5) / 10) * maxR, i, LIFE_AREAS.length); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(' ') : '';

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] font-semibold" style={{ color: viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)' }}>
          Savęs atradimas · {viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}
        </p>
        <h2 className="font-sans text-2xl sm:text-3xl font-extrabold tracking-[-0.025em] mt-1">Vidinis kompasas ir refleksija</h2>
      </div>

      <div className="flex flex-wrap gap-2">
        {([
          { id: 'ratas', label: 'Gyvenimo ratas', icon: Compass },
          { id: 'izvalgos', label: 'Nuotaikos ir energijos įžvalgos', icon: Activity },
          { id: 'dienorastis', label: 'Dienoraštis', icon: BookOpen },
          { id: 'retrospektyva', label: 'Mėnesio retrospektyva', icon: CalendarHeart },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold cursor-pointer" style={{ backgroundColor: active ? 'var(--accent)' : 'var(--surface)', borderColor: active ? 'var(--accent)' : 'var(--border)', color: active ? 'var(--accent-contrast)' : 'var(--text-muted)' }}>
              <Icon className="w-4 h-4" />{tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'ratas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="card p-5 sm:p-6 lg:col-span-6 flex flex-col items-center gap-4">
            <div className="w-full flex items-center justify-between">
              <h3 className="font-serif-display text-2xl font-semibold">Gyvenimo ratas</h3>
              <span className="text-2xl font-bold" style={{ color: 'var(--accent)' }}>{avgWheelScore} / 10</span>
            </div>
            <svg viewBox="0 0 420 400" className="w-full max-w-[390px] h-auto select-none">
              {[2, 4, 6, 8, 10].map((lvl) => <circle key={lvl} cx={cx} cy={cy} r={(lvl / 10) * maxR} fill="none" stroke="var(--border-strong)" strokeWidth={lvl === 10 ? 1.4 : 0.9} strokeDasharray={lvl === 10 ? undefined : '3 4'} />)}
              {LIFE_AREAS.map((a, i) => {
                const end = polarToCartesian(cx, cy, maxR, i, LIFE_AREAS.length);
                const lbl = polarToCartesian(cx, cy, maxR + 30, i, LIFE_AREAS.length);
                return (
                  <g key={a.id}>
                    <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="var(--border)" />
                    <text x={lbl.x} y={lbl.y} textAnchor="middle" dominantBaseline="middle" fill="var(--text)" fontSize="11.5" fontWeight="600">{a.shortLabel}</text>
                  </g>
                );
              })}
              {comparePoints && <polygon points={comparePoints} fill="var(--rest-soft)" stroke="var(--rest)" strokeWidth="1.8" strokeDasharray="5 4" />}
              <polygon points={currentPoints} fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.6" />
            </svg>
            <form onSubmit={handleSaveSnapshot} className="w-full flex gap-2">
              <input type="text" value={snapshotLabel} onChange={(e) => setSnapshotLabel(e.target.value)} placeholder="Išsaugoti pjūvį (pvz. Kovas)" className="input-field text-xs" />
              <button type="submit" className="btn-primary text-xs shrink-0"><Save className="w-3.5 h-3.5" />Išsaugoti</button>
            </form>
          </section>

          <section className="card p-5 sm:p-6 lg:col-span-6 space-y-3.5">
            <h3 className="font-serif-display text-2xl font-semibold">Įvertinkite 8 sritis</h3>
            {LIFE_AREAS.map((area) => {
              const val = wheelState.current[area.id] ?? 5;
              return (
                <div key={area.id} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{area.label}</span>
                    <span className="text-sm font-bold" style={{ color: 'var(--accent)' }}>{val}</span>
                  </div>
                  <input type="range" min={1} max={10} value={val} onChange={(e) => updateWheelScore(area.id, Number(e.target.value))} className="w-full accent-[var(--accent)] cursor-pointer" />
                </div>
              );
            })}
          </section>
        </div>
      )}

      {activeTab === 'izvalgos' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card p-4"><span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-muted)' }}><Heart className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />Vid. nuotaika</span><p className="text-2xl font-bold mt-1" style={{ color: 'var(--accent)' }}>{insights.avgMood ?? '—'} / 5</p></div>
          <div className="card p-4"><span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-muted)' }}><Zap className="w-3.5 h-3.5" style={{ color: 'var(--rest)' }} />Vid. energija</span><p className="text-2xl font-bold mt-1" style={{ color: 'var(--rest)' }}>{insights.avgEnergy ?? '—'} / 5</p></div>
          <div className="card p-4"><span className="text-xs" style={{ color: 'var(--text-muted)' }}>Energingiausia diena</span><p className="text-xl font-bold mt-1">{insights.bestWeekday ?? '—'}</p></div>
          <div className="card p-4"><span className="text-xs" style={{ color: 'var(--text-muted)' }}>Po poilsio dienos</span><p className="text-xl font-bold mt-1" style={{ color: 'var(--rest)' }}>{insights.postRestEnergyBoost !== null ? `+${insights.postRestEnergyBoost} balo` : '—'}</p></div>
        </div>
      )}

      {activeTab === 'dienorastis' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button type="button" onClick={() => setJournalFormOpen((o) => !o)} className="btn-primary text-xs"><Plus className="w-4 h-4" />Naujas įrašas</button>
          </div>
          {journalFormOpen && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!jContent.trim()) return;
                onUpdateData((prev) => ({ ...prev, journal: [{ id: createId('jr'), date: getDefault2027Today(), title: jTitle.trim() || 'Dienoraščio įrašas', prompt: '', content: jContent.trim(), mood: 4, scope: jScope, owner: role, updatedAt: new Date().toISOString() }, ...prev.journal] }));
                if (jScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
                setJTitle(''); setJContent(''); setJournalFormOpen(false);
              }}
              className="card p-5 space-y-3"
            >
              <input type="text" value={jTitle} onChange={(e) => setJTitle(e.target.value)} placeholder="Antraštė..." className="input-field" />
              <textarea rows={4} value={jContent} onChange={(e) => setJContent(e.target.value)} placeholder="Mintys..." className="input-field" required />
              <div className="flex items-center justify-between">
                <ScopeSelector value={jScope} onChange={setJScope} compact />
                <button type="submit" className="btn-primary text-xs">Išsaugoti</button>
              </div>
            </form>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleJournal.map((entry) => {
              const isShared = entry.scope === 'bendras';
              return (
                <article
                  key={entry.id}
                  className="card p-5 space-y-2"
                  style={{ borderLeftWidth: '3px', borderLeftColor: isShared ? 'var(--shared)' : 'var(--accent)' }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs" style={{ color: 'var(--text-subtle)' }}>{formatLithuanianDate(entry.date)}</span>
                      <h4 className="font-serif-display text-xl font-semibold">{entry.title}</h4>
                    </div>
                    <ScopeBadge scope={entry.scope} />
                  </div>
                  <p className="text-sm whitespace-pre-line" style={{ color: 'var(--text-muted)' }}>{entry.content}</p>
                  <div className="flex justify-end pt-2">
                    <button type="button" onClick={() => onUpdateData((prev) => ({ ...prev, journal: prev.journal.filter((j) => j.id !== entry.id) }))} className="p-1 opacity-70 hover:opacity-100 cursor-pointer" style={{ color: 'var(--danger)' }}><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'retrospektyva' && (
        <section className="card p-5 sm:p-6 space-y-4">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {MONTHS_LT.map((name, idx) => (
              <button key={name} type="button" onClick={() => setRetroMonth(idx + 1)} className="px-3 py-1.5 rounded-xl border text-xs font-medium shrink-0 cursor-pointer" style={{ backgroundColor: retroMonth === idx + 1 ? 'var(--accent)' : 'var(--surface)', borderColor: retroMonth === idx + 1 ? 'var(--accent)' : 'var(--border)', color: retroMonth === idx + 1 ? 'var(--accent-contrast)' : 'var(--text-muted)' }}>
                {name}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <textarea rows={4} value={currentRetro.wins} onChange={(e) => updateRetro('wins', e.target.value)} placeholder="1. Kas šį mėnesį pavyko ir džiugino?" className="input-field text-sm" />
            <textarea rows={4} value={currentRetro.lessons} onChange={(e) => updateRetro('lessons', e.target.value)} placeholder="2. Ką sužinojau apie savo ritmą ir ribas?" className="input-field text-sm" />
            <textarea rows={4} value={currentRetro.carryForward} onChange={(e) => updateRetro('carryForward', e.target.value)} placeholder="3. Ką noriu pasiimti į kitą mėnesį?" className="input-field text-sm" />
            <textarea rows={4} value={currentRetro.letGo} onChange={(e) => updateRetro('letGo', e.target.value)} placeholder="4. Ką švelniai paleidžiu?" className="input-field text-sm" />
          </div>
        </section>
      )}
    </div>
  );
}
