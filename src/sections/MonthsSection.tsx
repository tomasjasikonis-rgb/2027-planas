import { useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  ImagePlus,
  Layers,
  LayoutGrid,
  Plus,
  RotateCw,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { AppData, MonthPhoto, MonthPlan, PersonRole, VisibilityScope } from '../types';
import {
  formatLithuanianDate,
  formatShortLithuanianDate,
  getDaysInMonth,
  getMondayWeekdayIndex,
  MONTHS_LT,
  toDateKey,
  WEEKDAYS_SHORT_LT,
  YEAR,
} from '../lib/dates2027';
import { isDayActiveForPerson } from '../lib/rhythm';
import { createId, getRoleDisplayName } from '../lib/storage';
import { ScopeBadge, ScopeSelector } from '../components/ScopeBadge';
import { SeasonalBannerArt } from '../components/SeasonalBannerArt';

interface MonthsSectionProps {
  data: AppData;
  role: PersonRole;
  selectedMonth: number;
  onChangeMonth: (m: number) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onOpenDateInToday: (dateKey: string) => void;
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 760;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(reader.result as string); return; }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function MonthsSection({ data, role, selectedMonth, onChangeMonth, onUpdateData, onOpenDateInToday }: MonthsSectionProps) {
  const [focusText, setFocusText] = useState('');
  const [focusScope, setFocusScope] = useState<VisibilityScope>('as');
  const [galleryMode, setGalleryMode] = useState<'juosta' | 'lenta'>('juosta');
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [photoFormOpen, setPhotoFormOpen] = useState(false);
  const [noteFormOpen, setNoteFormOpen] = useState(false);
  const [noteCardText, setNoteCardText] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoDate, setPhotoDate] = useState(toDateKey(YEAR, selectedMonth, 1));
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoScope, setPhotoScope] = useState<VisibilityScope>('bendras');
  const [photoError, setPhotoError] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<{ imageUrl: string; caption: string; date: string } | null>(null);
  const [inspectedDay, setInspectedDay] = useState<string | null>(null);

  const monthPlan: MonthPlan = data.months[selectedMonth];
  const visibleFocuses = monthPlan.focuses.filter((f) => f.scope === 'bendras' || f.owner === role);
  const visiblePhotos = monthPlan.photos.filter((p) => p.scope === 'bendras' || p.owner === role);

  const daysInMonth = getDaysInMonth(selectedMonth);
  const monthEvents = (data.yearEvents ?? []).filter((ev) => {
    if (ev.scope === 'as' && ev.owner !== role) return false;
    return ev.startDate <= toDateKey(YEAR, selectedMonth, daysInMonth) && ev.endDate >= toDateKey(YEAR, selectedMonth, 1);
  });

  const updateMonth = (updater: (prev: MonthPlan) => MonthPlan) => {
    onUpdateData((prev) => ({ ...prev, months: { ...prev.months, [selectedMonth]: updater(prev.months[selectedMonth]) } }));
  };

  const updatePhotoItem = (id: string, patch: Partial<MonthPhoto>) => {
    updateMonth((m) => ({ ...m, photos: m.photos.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  };

  const handleAddMonthFocus = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = focusText.trim();
    if (!trimmed || visibleFocuses.length >= 3) return;
    updateMonth((m) => ({ ...m, focuses: [...m.focuses, { id: createId('mf'), text: trimmed, done: false, scope: focusScope, owner: role }] }));
    setFocusText('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const dataUrl = await compressImageFile(file);
      setPhotoUrlInput(dataUrl);
      if (!photoCaption.trim()) setPhotoCaption(file.name.replace(/\.[^.]+$/, ''));
    } catch {
      setPhotoError('Nepavyko apdoroti pasirinktos nuotraukos.');
    }
  };

  const handleAddPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoUrlInput.trim()) { setPhotoError('Pasirinkite nuotrauką arba nuorodą.'); return; }
    const idx = visiblePhotos.length;
    const newId = createId('ph');
    updateMonth((m) => ({
      ...m,
      photos: [{ id: newId, caption: photoCaption.trim() || `${MONTHS_LT[selectedMonth - 1]} akimirka`, date: photoDate, imageUrl: photoUrlInput.trim(), owner: role, scope: photoScope, boardX: (idx * 23 + 6) % 62, boardY: 12 + ((idx * 18) % 36), boardScale: 100, boardAngle: [-4, 3, -2, 5][idx % 4], boardZ: idx + 2 }, ...m.photos],
    }));
    setPhotoCaption(''); setPhotoUrlInput(''); setPhotoFormOpen(false); setPhotoError(''); setSelectedBoardId(newId);
  };

  const handleAddNoteCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteCardText.trim()) return;
    const idx = visiblePhotos.length;
    const newId = createId('nt');
    updateMonth((m) => ({
      ...m,
      photos: [{ id: newId, caption: noteCardText.trim(), date: toDateKey(YEAR, selectedMonth, 1), imageUrl: '', owner: role, scope: photoScope, isNoteCard: true, boardX: (idx * 21 + 14) % 64, boardY: 14 + ((idx * 17) % 38), boardScale: 100, boardAngle: [3, -5, 2, -3][idx % 4], boardZ: idx + 3 }, ...m.photos],
    }));
    setNoteCardText(''); setNoteFormOpen(false); setGalleryMode('lenta'); setSelectedBoardId(newId);
  };

  const firstDayOffset = getMondayWeekdayIndex(toDateKey(YEAR, selectedMonth, 1));
  const totalCells = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;
  const calendarCells: (string | null)[] = Array.from({ length: totalCells }, (_, i) => {
    const dayNum = i - firstDayOffset + 1;
    return dayNum >= 1 && dayNum <= daysInMonth ? toDateKey(YEAR, selectedMonth, dayNum) : null;
  });
  const settings = data.trackerSettings[role];
  const inspectedRecord = inspectedDay ? data.days[inspectedDay] : null;
  const inspectedLog = inspectedRecord?.byPerson[role];
  const activeBoardItem = visiblePhotos.find((p) => p.id === selectedBoardId) ?? visiblePhotos[0] ?? null;

  const selectMonth = (m: number) => {
    onChangeMonth(m);
    setPhotoDate(toDateKey(YEAR, m, 1));
    setInspectedDay(null);
    setSelectedBoardId(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <section className="card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 p-6 sm:p-7 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.22em] font-semibold" style={{ color: 'var(--accent)' }}>2027 · {selectedMonth} / 12 mėnuo</p>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => selectMonth(Math.max(1, selectedMonth - 1))} disabled={selectedMonth === 1} className="btn-ghost !p-2"><ChevronLeft className="w-4 h-4" /></button>
              <h2 className="font-serif-display text-4xl sm:text-5xl font-semibold leading-none">{MONTHS_LT[selectedMonth - 1]}</h2>
              <button type="button" onClick={() => selectMonth(Math.min(12, selectedMonth + 1))} disabled={selectedMonth === 12} className="btn-ghost !p-2"><ChevronRight className="w-4 h-4" /></button>
            </div>
            <p className="text-xs sm:text-sm italic" style={{ color: 'var(--text-muted)' }}>
              {monthPlan.intentionByPerson[role] || monthPlan.sharedIntention || 'Įrašykite šio mėnesio intenciją žemiau.'}
            </p>
          </div>
          <div className="lg:col-span-6 flex items-center justify-center px-4 py-2 border-t lg:border-t-0 lg:border-l" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--wire-fill)' }}>
            <SeasonalBannerArt month={selectedMonth} />
          </div>
        </div>
        <div className="px-4 py-2.5 border-t flex gap-1.5 overflow-x-auto" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}>
          {MONTHS_LT.map((name, idx) => {
            const m = idx + 1;
            const active = m === selectedMonth;
            return (
              <button key={name} type="button" onClick={() => selectMonth(m)} className="px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap cursor-pointer shrink-0" style={{ backgroundColor: active ? 'var(--accent)' : 'transparent', borderColor: active ? 'var(--accent)' : 'transparent', color: active ? 'var(--accent-contrast)' : 'var(--text-muted)' }}>
                {name}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b" style={{ borderColor: 'var(--border)' }}>
          <div>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold leading-none">{MONTHS_LT[selectedMonth - 1]} – kalendorius</h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Savaitgaliai subtiliai paryškinti · Spustelėkite dieną greitai peržiūrai.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[540px]">
            <div className="grid grid-cols-7 border-b" style={{ borderColor: 'var(--grid-line)', backgroundColor: 'var(--bg-elevated)' }}>
              {WEEKDAYS_SHORT_LT.map((wd, idx) => (
                <div key={wd} className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] border-r last:border-r-0" style={{ borderColor: 'var(--grid-line)', color: idx >= 5 ? 'var(--text-muted)' : 'var(--text-subtle)', backgroundColor: idx >= 5 ? 'var(--weekend-bg)' : 'transparent' }}>
                  {wd}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {calendarCells.map((dk, idx) => {
                const isWeekend = idx % 7 >= 5;
                if (!dk) return <div key={`empty-${idx}`} className="min-h-[84px] sm:min-h-[96px] border-r border-b last:border-r-0" style={{ borderColor: 'var(--grid-line)', backgroundColor: isWeekend ? 'var(--weekend-bg)' : 'color-mix(in srgb, var(--bg) 55%, transparent)' }} />;
                const dayNum = Number(dk.slice(8, 10));
                const rec = data.days[dk];
                const log = rec?.byPerson[role];
                const isRest = Boolean(log?.isRestDay);
                const isActive = isDayActiveForPerson(rec, role, settings);
                const isSelected = inspectedDay === dk;
                const daySpans = monthEvents.filter((ev) => ev.startDate <= dk && ev.endDate >= dk);

                return (
                  <button
                    key={dk}
                    type="button"
                    onClick={() => setInspectedDay(dk)}
                    className="min-h-[84px] sm:min-h-[96px] p-2 border-r border-b text-left flex flex-col justify-start gap-1.5 transition-colors cursor-pointer hover:bg-[var(--surface-hover)]"
                    style={{ borderColor: 'var(--grid-line)', backgroundColor: isSelected ? 'var(--accent-soft)' : isWeekend ? 'var(--weekend-bg)' : 'transparent' }}
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold tabular-nums" style={{ color: isRest ? 'var(--rest)' : isSelected ? 'var(--accent)' : 'var(--text)', border: isRest ? '1.5px solid var(--rest)' : isSelected ? '1.5px solid var(--accent)' : '1px solid transparent' }}>
                        {dayNum}
                      </span>
                      {isRest ? <Coffee className="w-3 h-3" style={{ color: 'var(--rest)' }} /> : isActive ? <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} /> : null}
                    </div>
                    <div className="space-y-1 w-full">
                      {daySpans.slice(0, 2).map((ev) => (
                        <div key={ev.id} className="text-[10px] font-medium px-1.5 py-0.5 rounded-[4px] truncate border" style={{ backgroundColor: ev.kind === 'kelione' || ev.kind === 'svente' ? 'var(--accent-soft)' : 'var(--surface-soft)', borderColor: ev.kind === 'kelione' || ev.kind === 'svente' ? 'var(--accent)' : 'var(--border-strong)' }}>
                          {ev.title}
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        {inspectedDay && (
          <div className="p-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}>
            <div>
              <p className="text-sm font-semibold">{formatLithuanianDate(inspectedDay)}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {inspectedLog ? `${inspectedLog.isRestDay ? 'Poilsio diena · ' : ''}Nuotaika: ${inspectedLog.mood ?? '—'}/5 · Energija: ${inspectedLog.energy ?? '—'}/5` : 'Šią dieną dar nėra įrašų.'}
              </p>
            </div>
            <button type="button" onClick={() => onOpenDateInToday(inspectedDay)} className="btn-primary text-xs shrink-0">Atverti Šiandienoje<ArrowUpRight className="w-4 h-4" /></button>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="card p-5 sm:p-6 lg:col-span-6 space-y-4">
          <h3 className="font-serif-display text-2xl font-semibold">Mėnesio intencija</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: 'var(--accent)' }}>Mano intencija ({getRoleDisplayName(data, role)})</label>
              <textarea rows={2} value={monthPlan.intentionByPerson[role]} onChange={(e) => updateMonth((m) => ({ ...m, intentionByPerson: { ...m.intentionByPerson, [role]: e.target.value } }))} className="input-field resize-none text-sm" />
            </div>
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: 'var(--shared)' }}>Mūsų bendra mėnesio intencija</label>
              <textarea rows={2} value={monthPlan.sharedIntention} onChange={(e) => updateMonth((m) => ({ ...m, sharedIntention: e.target.value }))} className="input-field resize-none text-sm" />
            </div>
          </div>
        </section>

        <section className="card p-5 sm:p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif-display text-2xl font-semibold">3 mėnesio fokusai</h3>
            <span className="px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 tabular-nums" style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border-strong)', color: 'var(--accent)' }}>
              {visibleFocuses.length} / 3
            </span>
          </div>
          <ul className="space-y-2">
            {visibleFocuses.map((f) => (
              <li key={f.id} className="flex items-center gap-3 p-3 rounded-xl border" style={{ backgroundColor: f.done ? 'var(--accent-soft)' : 'var(--bg-elevated)', borderColor: f.done ? 'var(--border-strong)' : 'var(--border)' }}>
                <button type="button" onClick={() => updateMonth((m) => ({ ...m, focuses: m.focuses.map((item) => (item.id === f.id ? { ...item, done: !item.done } : item)) }))} className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer" style={{ backgroundColor: f.done ? 'var(--accent)' : 'transparent', borderColor: f.done ? 'var(--accent)' : 'var(--border-strong)', color: 'var(--accent-contrast)' }}>
                  {f.done && <Check className="w-3 h-3" />}
                </button>
                <span className={`flex-1 text-sm ${f.done ? 'line-through opacity-70' : ''}`}>{f.text}</span>
                <ScopeBadge scope={f.scope} />
                <button type="button" onClick={() => updateMonth((m) => ({ ...m, focuses: m.focuses.filter((item) => item.id !== f.id) }))} className="p-1 opacity-70 hover:opacity-100 cursor-pointer" style={{ color: 'var(--danger)' }}><Trash2 className="w-3.5 h-3.5" /></button>
              </li>
            ))}
          </ul>
          {visibleFocuses.length < 3 && (
            <form onSubmit={handleAddMonthFocus} className="space-y-2">
              <input type="text" value={focusText} onChange={(e) => setFocusText(e.target.value)} placeholder="Pridėti mėnesio fokusą..." className="input-field" />
              <div className="flex items-center justify-between gap-2">
                <ScopeSelector value={focusScope} onChange={setFocusScope} compact />
                <button type="submit" disabled={!focusText.trim()} className="btn-primary shrink-0"><Plus className="w-4 h-4" />Pridėti</button>
              </div>
            </form>
          )}
        </section>
      </div>

      <section className="card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold flex items-center gap-2">
            <Camera className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            Nuotraukų juosta ir vizijų lenta
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg p-0.5 border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
              <button type="button" onClick={() => setGalleryMode('juosta')} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer" style={{ backgroundColor: galleryMode === 'juosta' ? 'var(--surface-hover)' : 'transparent', color: galleryMode === 'juosta' ? 'var(--text)' : 'var(--text-muted)' }}><LayoutGrid className="w-3.5 h-3.5" />Juosta</button>
              <button type="button" onClick={() => setGalleryMode('lenta')} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer" style={{ backgroundColor: galleryMode === 'lenta' ? 'var(--surface-hover)' : 'transparent', color: galleryMode === 'lenta' ? 'var(--text)' : 'var(--text-muted)' }}><Layers className="w-3.5 h-3.5" />Vizijų lenta</button>
            </div>
            <button type="button" onClick={() => { setNoteFormOpen((o) => !o); setPhotoFormOpen(false); }} className="btn-ghost text-xs"><StickyNote className="w-3.5 h-3.5" />Pridėti mintį</button>
            <button type="button" onClick={() => { setPhotoFormOpen((o) => !o); setNoteFormOpen(false); }} className="btn-primary text-xs"><ImagePlus className="w-3.5 h-3.5" />Pridėti nuotrauką</button>
          </div>
        </div>

        {noteFormOpen && (
          <form onSubmit={handleAddNoteCard} className="card-soft p-4 space-y-3">
            <input type="text" value={noteCardText} onChange={(e) => setNoteCardText(e.target.value)} placeholder="Trumpa minties kortelė..." className="input-field" autoFocus />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNoteFormOpen(false)} className="btn-ghost text-xs">Atšaukti</button>
              <button type="submit" disabled={!noteCardText.trim()} className="btn-primary text-xs">Pridėti</button>
            </div>
          </form>
        )}

        {photoFormOpen && (
          <form onSubmit={handleAddPhoto} className="card-soft p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="file" accept="image/*" onChange={handleFileUpload} className="input-field !py-1.5 text-xs" />
              <input type="url" value={photoUrlInput.startsWith('data:') ? '' : photoUrlInput} onChange={(e) => setPhotoUrlInput(e.target.value)} placeholder="Arba nuotraukos nuoroda https://..." className="input-field text-xs" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <input type="text" value={photoCaption} onChange={(e) => setPhotoCaption(e.target.value)} placeholder="Prierašas..." className="input-field text-sm" />
              <input type="date" min={toDateKey(YEAR, selectedMonth, 1)} max={toDateKey(YEAR, selectedMonth, daysInMonth)} value={photoDate} onChange={(e) => setPhotoDate(e.target.value)} className="input-field text-sm" />
              <div className="flex items-center justify-between gap-2">
                <ScopeSelector value={photoScope} onChange={setPhotoScope} compact />
                <button type="submit" className="btn-primary text-xs shrink-0">Išsaugoti</button>
              </div>
            </div>
            {photoError && <p className="text-xs" style={{ color: 'var(--danger)' }}>{photoError}</p>}
          </form>
        )}

        {galleryMode === 'juosta' ? (
          <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
            {visiblePhotos.map((photo) => (
              <figure key={photo.id} className="w-64 sm:w-72 shrink-0 snap-start rounded-xl overflow-hidden border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
                {photo.isNoteCard || !photo.imageUrl ? (
                  <div className="aspect-[3/2] p-5 flex items-center justify-center text-center font-serif-display text-xl italic">„{photo.caption}“</div>
                ) : (
                  <button type="button" onClick={() => setLightboxPhoto({ imageUrl: photo.imageUrl, caption: photo.caption, date: photo.date })} className="block w-full aspect-[3/2] overflow-hidden cursor-pointer">
                    <img src={photo.imageUrl} alt={photo.caption} className="w-full h-full object-cover" />
                  </button>
                )}
                <figcaption className="p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium">{photo.caption}</p>
                    <button type="button" onClick={() => updateMonth((m) => ({ ...m, photos: m.photos.filter((p) => p.id !== photo.id) }))} className="p-1 opacity-60 hover:opacity-100 cursor-pointer" style={{ color: 'var(--danger)' }}><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span style={{ color: 'var(--text-subtle)' }}>{formatShortLithuanianDate(photo.date)}</span>
                    <ScopeBadge scope={photo.scope} />
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative w-full h-[380px] sm:h-[420px] rounded-xl border overflow-hidden" style={{ backgroundColor: 'var(--wire-fill)', borderColor: 'var(--border-strong)', backgroundImage: 'radial-gradient(var(--border) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
              {visiblePhotos.map((photo, idx) => {
                const isSelected = activeBoardItem?.id === photo.id;
                const x = photo.boardX ?? ((idx * 27 + 6) % 62);
                const y = photo.boardY ?? (12 + ((idx * 18) % 36));
                const scale = (photo.boardScale ?? 100) / 100;
                const angle = photo.boardAngle ?? [-4, 3, -2, 5][idx % 4];
                return (
                  <div
                    key={photo.id}
                    onClick={() => setSelectedBoardId(photo.id)}
                    className="absolute w-44 sm:w-56 rounded-lg overflow-hidden border shadow-2xl cursor-pointer"
                    style={{ left: `${x}%`, top: `${y}%`, zIndex: isSelected ? 40 : (photo.boardZ ?? idx + 1), transform: `rotate(${angle}deg) scale(${scale})`, transformOrigin: 'top left', borderColor: isSelected ? 'var(--accent)' : 'var(--border-strong)', backgroundColor: 'var(--surface)' }}
                  >
                    {photo.isNoteCard || !photo.imageUrl ? (
                      <div className="p-4 text-center font-serif-display text-lg italic">„{photo.caption}“</div>
                    ) : (
                      <>
                        <img src={photo.imageUrl} alt={photo.caption} className="w-full aspect-[3/2] object-cover block" />
                        <div className="px-2.5 py-1.5 text-[11px] font-medium truncate">{photo.caption}</div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            {activeBoardItem && (
              <div className="card-soft p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="font-semibold truncate max-w-[180px]">{activeBoardItem.caption}</span>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5">Dydis<input type="range" min={75} max={135} value={activeBoardItem.boardScale ?? 100} onChange={(e) => updatePhotoItem(activeBoardItem.id, { boardScale: Number(e.target.value) })} className="w-20 accent-[var(--accent)]" /></label>
                  <label className="inline-flex items-center gap-1.5"><RotateCw className="w-3.5 h-3.5" /><input type="range" min={-15} max={15} value={activeBoardItem.boardAngle ?? 0} onChange={(e) => updatePhotoItem(activeBoardItem.id, { boardAngle: Number(e.target.value) })} className="w-20 accent-[var(--accent)]" /></label>
                  <button type="button" onClick={() => updatePhotoItem(activeBoardItem.id, { boardZ: visiblePhotos.reduce((m, p) => Math.max(m, p.boardZ ?? 1), 1) + 1 })} className="btn-ghost !py-1 !px-2.5 text-xs">Į priekį</button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {lightboxPhoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(4, 5, 8, 0.88)', backdropFilter: 'blur(8px)' }} onClick={() => setLightboxPhoto(null)}>
          <div className="card max-w-2xl w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <img src={lightboxPhoto.imageUrl} alt={lightboxPhoto.caption} className="w-full max-h-[70dvh] object-contain bg-black/50" />
            <div className="p-4 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm">{lightboxPhoto.caption}</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{formatLithuanianDate(lightboxPhoto.date)}</p>
              </div>
              <button type="button" onClick={() => setLightboxPhoto(null)} className="btn-ghost !p-2"><X className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
