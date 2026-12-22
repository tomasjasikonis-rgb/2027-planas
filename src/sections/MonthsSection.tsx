import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  Maximize2,
  Minimize2,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { AppData, MonthPhoto, MonthPlan, PersonRole, ViewMode, VisibilityScope, YearSpanEvent } from '../types';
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
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { ScopeBadge, ScopeSelector, useScopeLabels } from '../components/ScopeBadge';
import { SeasonalBannerArt } from '../components/SeasonalBannerArt';

interface MonthsSectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  selectedMonth: number;
  selectedYear: number;
  onChangeMonth: (m: number, y?: number) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onOpenDateInToday: (dateKey: string) => void;
}

interface WeekRibbon {
  event: YearSpanEvent;
  startCol: number;
  endCol: number;
  lane: number;
  continuesLeft: boolean;
  continuesRight: boolean;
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
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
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

function layoutWeekRibbons(weekDates: (string | null)[], events: YearSpanEvent[]): WeekRibbon[] {
  const validEntries = weekDates
    .map((dk, col) => (dk ? { dk, col } : null))
    .filter((v): v is { dk: string; col: number } => v !== null);
  if (validEntries.length === 0) return [];

  const firstEntry = validEntries[0];
  const lastEntry = validEntries[validEntries.length - 1];

  const overlapping = events
    .filter((ev) => ev.startDate <= lastEntry.dk && ev.endDate >= firstEntry.dk)
    .map((ev) => {
      const startCol = validEntries.find((v) => v.dk >= ev.startDate)?.col ?? firstEntry.col;
      let endCol = lastEntry.col;
      for (let i = validEntries.length - 1; i >= 0; i--) {
        if (validEntries[i].dk <= ev.endDate) {
          endCol = validEntries[i].col;
          break;
        }
      }
      return {
        event: ev,
        startCol,
        endCol,
        continuesLeft: ev.startDate < firstEntry.dk,
        continuesRight: ev.endDate > lastEntry.dk,
      };
    })
    .sort((a, b) => a.startCol - b.startCol || b.endCol - a.endCol);

  const laneEnds: number[] = [];
  return overlapping.map((item) => {
    let lane = laneEnds.findIndex((e) => e < item.startCol);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.endCol);
    } else {
      laneEnds[lane] = item.endCol;
    }
    return { ...item, lane };
  });
}

function getEventRibbonStyle(ev: YearSpanEvent) {
  if (ev.scope === 'bendras') {
    return {
      bg: 'color-mix(in srgb, var(--shared) 22%, var(--surface))',
      border: 'var(--shared)',
      text: 'var(--text)',
    };
  }
  return {
    bg: 'color-mix(in srgb, var(--accent) 20%, var(--surface))',
    border: 'var(--accent)',
    text: 'var(--text)',
  };
}

export function MonthsSection({ data, role, viewMode, onChangeViewMode, selectedMonth, selectedYear, onChangeMonth, onUpdateData, onOpenDateInToday }: MonthsSectionProps) {
  const scopeLabels = useScopeLabels();
  const [focusText, setFocusText] = useState('');
  const [focusScope, setFocusScope] = useState<VisibilityScope>('as');
  const [galleryMode, setGalleryMode] = useState<'juosta' | 'lenta'>('lenta');
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [boardFullscreen, setBoardFullscreen] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'next' | 'prev'>('next');
  const [photoFormOpen, setPhotoFormOpen] = useState(false);
  const [noteFormOpen, setNoteFormOpen] = useState(false);
  const [noteCardText, setNoteCardText] = useState('');
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoDate, setPhotoDate] = useState(toDateKey(selectedYear, selectedMonth, 1));
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoScope, setPhotoScope] = useState<VisibilityScope>('bendras');
  const [photoError, setPhotoError] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<{ imageUrl: string; caption: string; date: string } | null>(null);
  const [inspectedDay, setInspectedDay] = useState<string | null>(null);

  useMobileBackClose(Boolean(lightboxPhoto || boardFullscreen || photoFormOpen || noteFormOpen || inspectedDay), () => {
    if (lightboxPhoto) setLightboxPhoto(null);
    else if (boardFullscreen) setBoardFullscreen(false);
    else if (photoFormOpen) {
      setPhotoFormOpen(false);
      setPhotoError('');
    } else if (noteFormOpen) {
      setNoteFormOpen(false);
      setNoteCardText('');
    } else if (inspectedDay) {
      setInspectedDay(null);
    }
  });

  useEffect(() => {
    if (!boardFullscreen && !lightboxPhoto && !photoFormOpen && !noteFormOpen && !inspectedDay && !selectedBoardId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      if (lightboxPhoto) {
        setLightboxPhoto(null);
      } else if (boardFullscreen) {
        setBoardFullscreen(false);
      } else if (photoFormOpen) {
        setPhotoFormOpen(false);
        setPhotoError('');
      } else if (noteFormOpen) {
        setNoteFormOpen(false);
        setNoteCardText('');
      } else if (inspectedDay) {
        setInspectedDay(null);
      } else if (selectedBoardId) {
        setSelectedBoardId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [boardFullscreen, lightboxPhoto, photoFormOpen, noteFormOpen, inspectedDay, selectedBoardId]);

  // Sklandus Vizijų lentos tempimas (pelė ir prisilietimas)
  const boardCanvasRef = useRef<HTMLDivElement | null>(null);
  const fullscreenCanvasRef = useRef<HTMLDivElement | null>(null);
  const [draggingCard, setDraggingCard] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    liveX: number;
    liveY: number;
    canvasW: number;
    canvasH: number;
  } | null>(null);

  const monthPlan: MonthPlan = data.months[selectedMonth];
  const visibleFocuses = monthPlan.focuses.filter((f) =>
    viewMode === 'as' ? f.scope === 'as' && f.owner === role : (f.scope === 'as' && f.owner === role) || f.scope === 'bendras'
  );
  const visiblePhotos = monthPlan.photos.filter((p) =>
    viewMode === 'as' ? p.scope === 'as' && p.owner === role : (p.scope === 'as' && p.owner === role) || p.scope === 'bendras'
  );

  const daysInMonth = getDaysInMonth(selectedMonth, selectedYear);
  const monthEvents = useMemo(
    () =>
      (data.yearEvents ?? []).filter((ev) => {
        const allowed = viewMode === 'as' ? ev.scope === 'as' && ev.owner === role : (ev.scope === 'as' && ev.owner === role) || ev.scope === 'bendras';
        if (!allowed) return false;
        return ev.startDate <= toDateKey(selectedYear, selectedMonth, daysInMonth) && ev.endDate >= toDateKey(selectedYear, selectedMonth, 1);
      }),
    [data.yearEvents, daysInMonth, role, selectedMonth, selectedYear, viewMode]
  );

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
    if (focusScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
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
    if (!photoUrlInput.trim()) {
      setPhotoError('Pasirinkite nuotrauką arba nuorodą.');
      return;
    }
    const idx = visiblePhotos.length;
    const newId = createId('ph');
    updateMonth((m) => ({
      ...m,
      photos: [
        {
          id: newId,
          caption: photoCaption.trim() || `${MONTHS_LT[selectedMonth - 1]} akimirka`,
          date: photoDate,
          imageUrl: photoUrlInput.trim(),
          owner: role,
          scope: photoScope,
          boardX: (idx * 22 + 6) % 64,
          boardY: 10 + ((idx * 17) % 42),
          boardScale: 100,
          boardAngle: [-4, 3, -2, 5][idx % 4],
          boardZ: visiblePhotos.reduce((max, p) => Math.max(max, p.boardZ ?? 1), 1) + 1,
        },
        ...m.photos,
      ],
    }));
    setPhotoCaption('');
    setPhotoUrlInput('');
    setPhotoFormOpen(false);
    setPhotoError('');
    setSelectedBoardId(newId);
    if (photoScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
  };

  const handleAddNoteCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteCardText.trim()) return;
    const idx = visiblePhotos.length;
    const newId = createId('nt');
    updateMonth((m) => ({
      ...m,
      photos: [
        {
          id: newId,
          caption: noteCardText.trim(),
          date: toDateKey(selectedYear, selectedMonth, 1),
          imageUrl: '',
          owner: role,
          scope: photoScope,
          isNoteCard: true,
          boardX: (idx * 20 + 12) % 64,
          boardY: 12 + ((idx * 16) % 42),
          boardScale: 100,
          boardAngle: [3, -4, 2, -3][idx % 4],
          boardZ: visiblePhotos.reduce((max, p) => Math.max(max, p.boardZ ?? 1), 1) + 1,
        },
        ...m.photos,
      ],
    }));
    setNoteCardText('');
    setNoteFormOpen(false);
    setGalleryMode('lenta');
    setSelectedBoardId(newId);
    if (photoScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
  };

  // Automatinis estetiškas koliažo išdėstymas („Išdėlioti gražiai“)
  const handleAutoArrangeBoard = () => {
    if (visiblePhotos.length === 0) return;
    const visibleIds = new Set(visiblePhotos.map((p) => p.id));
    const cols = visiblePhotos.length <= 2 ? visiblePhotos.length : visiblePhotos.length <= 6 ? 3 : 4;
    const rows = Math.ceil(visiblePhotos.length / cols);
    const angles = [-3.5, 2.5, -2, 3.2, -1.8, 2.8];

    updateMonth((m) => {
      let visIdx = 0;
      return {
        ...m,
        photos: m.photos.map((p) => {
          if (!visibleIds.has(p.id)) return p;
          const col = visIdx % cols;
          const row = Math.floor(visIdx / cols);
          const x = cols === 1 ? 34 : 5 + col * (66 / Math.max(1, cols - 1));
          const y = rows === 1 ? 18 : 8 + row * (48 / Math.max(1, rows - 1)) + (col % 2 === 1 ? 5 : 0);
          const next = {
            ...p,
            boardX: Math.round(Math.min(72, Math.max(4, x))),
            boardY: Math.round(Math.min(62, Math.max(6, y))),
            boardScale: visiblePhotos.length > 6 ? 90 : 100,
            boardAngle: angles[visIdx % angles.length],
            boardZ: visIdx + 2,
          };
          visIdx++;
          return next;
        }),
      };
    });
  };

  const handleBoardPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    photo: MonthPhoto,
    idx: number,
    isFs: boolean
  ) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const canvas = isFs ? fullscreenCanvasRef.current : boardCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedBoardId(photo.id);

    const maxZ = visiblePhotos.reduce((m, p) => Math.max(m, p.boardZ ?? 1), 1);
    if ((photo.boardZ ?? 1) < maxZ) {
      updatePhotoItem(photo.id, { boardZ: maxZ + 1 });
    }

    const originX = photo.boardX ?? ((idx * 25 + 6) % 62);
    const originY = photo.boardY ?? (12 + ((idx * 18) % 36));
    setDraggingCard({
      id: photo.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX,
      originY,
      liveX: originX,
      liveY: originY,
      canvasW: rect.width,
      canvasH: rect.height,
    });
  };

  const handleBoardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingCard) return;
    const dxPct = ((e.clientX - draggingCard.startClientX) / draggingCard.canvasW) * 100;
    const dyPct = ((e.clientY - draggingCard.startClientY) / draggingCard.canvasH) * 100;
    const nextX = Math.max(1, Math.min(76, draggingCard.originX + dxPct));
    const nextY = Math.max(2, Math.min(72, draggingCard.originY + dyPct));
    setDraggingCard((prev) => (prev ? { ...prev, liveX: nextX, liveY: nextY } : null));
  };

  const handleBoardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingCard) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    const { id, liveX, liveY, originX, originY } = draggingCard;
    setDraggingCard(null);
    if (Math.abs(liveX - originX) > 0.3 || Math.abs(liveY - originY) > 0.3) {
      updatePhotoItem(id, { boardX: Math.round(liveX * 10) / 10, boardY: Math.round(liveY * 10) / 10 });
    }
  };

  // Mėnesio savaitės su vientisomis įvykių juostomis
  const weeks = useMemo(() => {
    const firstDayOffset = getMondayWeekdayIndex(toDateKey(selectedYear, selectedMonth, 1));
    const totalCells = Math.ceil((firstDayOffset + daysInMonth) / 7) * 7;
    const allCells: (string | null)[] = Array.from({ length: totalCells }, (_, i) => {
      const dayNum = i - firstDayOffset + 1;
      return dayNum >= 1 && dayNum <= daysInMonth ? toDateKey(selectedYear, selectedMonth, dayNum) : null;
    });
    const out: { days: (string | null)[]; ribbons: WeekRibbon[]; maxLanes: number }[] = [];
    for (let w = 0; w < allCells.length; w += 7) {
      const slice = allCells.slice(w, w + 7);
      const ribbons = layoutWeekRibbons(slice, monthEvents);
      const maxLanes = ribbons.reduce((m, r) => Math.max(m, r.lane + 1), 0);
      out.push({ days: slice, ribbons, maxLanes });
    }
    return out;
  }, [daysInMonth, monthEvents, selectedMonth, selectedYear]);

  const settings = data.trackerSettings[role];
  const inspectedRecord = inspectedDay ? data.days[inspectedDay] : null;
  const inspectedLog = inspectedRecord?.byPerson[role];
  const activeBoardItem = visiblePhotos.find((p) => p.id === selectedBoardId) ?? visiblePhotos[0] ?? null;

  const selectMonthYear = (m: number, y: number = selectedYear) => {
    if (m === selectedMonth && y === selectedYear) return;
    const isForward = y > selectedYear || (y === selectedYear && m > selectedMonth);
    setFlipDirection(isForward ? 'next' : 'prev');
    onChangeMonth(m, y);
    setPhotoDate(toDateKey(y, m, 1));
    setInspectedDay(null);
    setSelectedBoardId(null);
  };

  const canGoPrevMonth = selectedYear > 2026 || (selectedYear === 2026 && selectedMonth > 12);
  const canGoNextMonth = selectedYear < YEAR || (selectedYear === YEAR && selectedMonth < 12);

  const stepMonth = (delta: -1 | 1) => {
    if (delta === -1) {
      if (!canGoPrevMonth) return;
      if (selectedMonth === 1) selectMonthYear(12, selectedYear - 1);
      else selectMonthYear(selectedMonth - 1, selectedYear);
    } else {
      if (!canGoNextMonth) return;
      if (selectedMonth === 12) selectMonthYear(1, selectedYear + 1);
      else selectMonthYear(selectedMonth + 1, selectedYear);
    }
  };

  const renderVisionCanvas = (isFs: boolean) => (
    <div className="space-y-3">
      <div
        ref={isFs ? fullscreenCanvasRef : boardCanvasRef}
        className={`relative w-full rounded-xl border overflow-hidden select-none touch-none ${
          isFs ? 'h-[72dvh]' : 'h-[400px] sm:h-[460px]'
        }`}
        style={{
          backgroundColor: 'var(--wire-fill)',
          borderColor: 'var(--border-strong)',
          backgroundImage: 'radial-gradient(var(--border-strong) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      >
        {visiblePhotos.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-3">
            <Sparkles className="w-7 h-7" style={{ color: 'var(--accent)' }} />
            <p className="font-serif-display text-2xl">
              {MONTHS_LT[selectedMonth - 1]} vizijų lenta dar tuščia
            </p>
            <p className="text-xs max-w-sm" style={{ color: 'var(--text-muted)' }}>
              Pridėkite mėnesio nuotraukų arba įkvėpimo minčių – galėsite jas laisvai stumdyti, sukioti ir didinti.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setBoardFullscreen(false);
                  setNoteFormOpen(true);
                  setPhotoFormOpen(false);
                }}
                className="btn-ghost text-xs"
              >
                <StickyNote className="w-3.5 h-3.5" />
                Pridėti mintį
              </button>
              <button
                type="button"
                onClick={() => {
                  setBoardFullscreen(false);
                  setPhotoFormOpen(true);
                  setNoteFormOpen(false);
                }}
                className="btn-primary text-xs"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Pridėti nuotrauką
              </button>
            </div>
          </div>
        ) : (
          visiblePhotos.map((photo, idx) => {
            const isSelected = activeBoardItem?.id === photo.id;
            const isDragging = draggingCard?.id === photo.id;
            const x = isDragging ? draggingCard.liveX : (photo.boardX ?? ((idx * 25 + 6) % 62));
            const y = isDragging ? draggingCard.liveY : (photo.boardY ?? (12 + ((idx * 18) % 36)));
            const scale = (photo.boardScale ?? 100) / 100;
            const angle = photo.boardAngle ?? [-4, 3, -2, 5][idx % 4];

            return (
              <div
                key={photo.id}
                onPointerDown={(e) => handleBoardPointerDown(e, photo, idx, isFs)}
                onPointerMove={isDragging ? handleBoardPointerMove : undefined}
                onPointerUp={isDragging ? handleBoardPointerUp : undefined}
                onPointerCancel={isDragging ? handleBoardPointerUp : undefined}
                className={`absolute w-44 sm:w-56 rounded-xl overflow-hidden border ${
                  isDragging ? 'cursor-grabbing shadow-[0_24px_60px_rgba(0,0,0,0.7)]' : 'cursor-grab shadow-2xl transition-[box-shadow,border-color,transform] duration-200'
                }`}
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  zIndex: isDragging ? 60 : isSelected ? 45 : (photo.boardZ ?? idx + 1),
                  transform: `rotate(${angle}deg) scale(${isDragging ? scale * 1.03 : scale})`,
                  transformOrigin: 'top left',
                  borderColor: isSelected || isDragging ? 'var(--accent)' : 'var(--border-strong)',
                  backgroundColor: 'var(--surface)',
                }}
              >
                {photo.isNoteCard || !photo.imageUrl ? (
                  <div className="p-4 sm:p-5 text-center font-sans not-italic text-base sm:text-[17px] font-semibold leading-relaxed">
                    „{photo.caption}“
                  </div>
                ) : (
                  <>
                    <img
                      src={photo.imageUrl}
                      alt={photo.caption}
                      draggable={false}
                      className="w-full aspect-[3/2] object-cover block pointer-events-none"
                    />
                    <div className="px-2.5 py-1.5 text-[11px] font-medium truncate flex items-center justify-between gap-1.5">
                      <span className="truncate">{photo.caption}</span>
                      <Move className="w-3 h-3 shrink-0 opacity-45" />
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Plaukiojanti Daymark stiliaus valdymo juosta */}
      <div className="card-soft p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button type="button" onClick={handleAutoArrangeBoard} disabled={visiblePhotos.length === 0} className="btn-ghost !py-1.5 !px-2.5 text-xs">
            <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            Išdėlioti gražiai
          </button>
          {activeBoardItem && (
            <span className="font-semibold truncate max-w-[170px] px-1" style={{ color: 'var(--text-muted)' }}>
              {activeBoardItem.caption}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {activeBoardItem && (
            <>
              <label className="inline-flex items-center gap-1.5">
                <span style={{ color: 'var(--text-muted)' }}>Dydis</span>
                <input
                  type="range"
                  min={65}
                  max={145}
                  value={activeBoardItem.boardScale ?? 100}
                  onChange={(e) => updatePhotoItem(activeBoardItem.id, { boardScale: Number(e.target.value) })}
                  className="w-20 accent-[var(--accent)] cursor-pointer"
                />
              </label>
              <label className="inline-flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="range"
                  min={-20}
                  max={20}
                  value={activeBoardItem.boardAngle ?? 0}
                  onChange={(e) => updatePhotoItem(activeBoardItem.id, { boardAngle: Number(e.target.value) })}
                  className="w-20 accent-[var(--accent)] cursor-pointer"
                />
              </label>
              <button
                type="button"
                onClick={() => updatePhotoItem(activeBoardItem.id, { boardAngle: 0, boardScale: 100 })}
                className="btn-ghost !p-1.5"
                title="Ištiesinti (0°)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updatePhotoItem(activeBoardItem.id, {
                    boardZ: visiblePhotos.reduce((m, p) => Math.max(m, p.boardZ ?? 1), 1) + 1,
                  })
                }
                className="btn-ghost !py-1.5 !px-2.5 text-xs"
              >
                Į priekį
              </button>
              <button
                type="button"
                onClick={() => {
                  updateMonth((m) => ({ ...m, photos: m.photos.filter((p) => p.id !== activeBoardItem.id) }));
                  setSelectedBoardId(null);
                }}
                className="btn-ghost !p-1.5"
                style={{ color: 'var(--danger)' }}
                title="Ištrinti pasirinktą kortelę"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setBoardFullscreen((f) => !f)}
            className="btn-primary !py-1.5 !px-2.5 text-xs"
          >
            {isFs ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {isFs ? 'Uždaryti' : 'Pilnas ekranas'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Viršutinė mėnesio kortelė su 12 unikalių gyvų piešinių ir mėnesių juosta */}
      <section className="card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 p-6 sm:p-7 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.22em] font-semibold" style={{ color: viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)' }}>
              {selectedYear} · {selectedMonth} / 12 mėnuo · {viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}
            </p>
            <div className="inline-flex items-center gap-3">
              <button
                type="button"
                onClick={() => stepMonth(-1)}
                disabled={!canGoPrevMonth}
                className="btn-ghost !p-2 shrink-0"
                aria-label="Ankstesnis mėnuo"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2
                key={`month-title-${selectedYear}-${selectedMonth}`}
                className="font-sans text-2xl sm:text-4xl font-extrabold tracking-[-0.025em] leading-none w-[195px] sm:w-[240px] text-center whitespace-nowrap shrink-0 animate-fade-in"
              >
                {MONTHS_LT[selectedMonth - 1]}
              </h2>
              <button
                type="button"
                onClick={() => stepMonth(1)}
                disabled={!canGoNextMonth}
                className="btn-ghost !p-2 shrink-0"
                aria-label="Kitas mėnuo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <p
              key={`month-int-${selectedMonth}`}
              className="text-xs sm:text-sm italic animate-fade-in"
              style={{ color: 'var(--text-muted)' }}
            >
              {monthPlan.intentionByPerson[role] || monthPlan.sharedIntention || 'Įrašykite šio mėnesio intenciją žemiau.'}
            </p>
          </div>
          <div
            key={`hero-art-${selectedMonth}`}
            className={`lg:col-span-6 flex items-center justify-center px-4 py-2 border-t lg:border-t-0 lg:border-l ${
              flipDirection === 'next' ? 'animate-page-next' : 'animate-page-prev'
            }`}
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--wire-fill)' }}
          >
            <SeasonalBannerArt month={selectedMonth} />
          </div>
        </div>

        <div
          className="px-4 py-2.5 border-t flex gap-1.5 overflow-x-auto"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <button
            type="button"
            onClick={() => selectMonthYear(12, 2026)}
            className="px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap cursor-pointer shrink-0 transition-all duration-200"
            style={{
              backgroundColor: selectedYear === 2026 && selectedMonth === 12 ? 'var(--accent)' : 'transparent',
              borderColor: selectedYear === 2026 && selectedMonth === 12 ? 'var(--accent)' : 'var(--border)',
              color: selectedYear === 2026 && selectedMonth === 12 ? 'var(--accent-contrast)' : 'var(--text-muted)',
            }}
          >
            Gruodis ’26
          </button>
          {MONTHS_LT.map((name, idx) => {
            const m = idx + 1;
            const active = selectedYear === YEAR && m === selectedMonth;
            return (
              <button
                key={name}
                type="button"
                onClick={() => selectMonthYear(m, YEAR)}
                className="px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap cursor-pointer shrink-0 transition-all duration-200"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'transparent',
                  borderColor: active ? 'var(--accent)' : 'transparent',
                  color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
                }}
              >
                {name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Mėnesio kalendorius su vientisomis horizontaliai besidriekiančiomis kelionių/įvykių juostomis */}
      <section
        key={`cal-${selectedMonth}`}
        className={`card overflow-hidden ${flipDirection === 'next' ? 'animate-page-next' : 'animate-page-prev'}`}
      >
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b" style={{ borderColor: 'var(--border)' }}>
          <div>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold leading-none">
              {MONTHS_LT[selectedMonth - 1]} – kalendorius
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Kelių dienų įvykiai ir kelionės driekiasi vientisomis juostomis · Spustelėkite dieną peržiūrai.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[580px]">
            <div className="grid grid-cols-7 border-b" style={{ borderColor: 'var(--grid-line)', backgroundColor: 'var(--bg-elevated)' }}>
              {WEEKDAYS_SHORT_LT.map((wd, idx) => (
                <div
                  key={wd}
                  className="py-2.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] border-r last:border-r-0"
                  style={{
                    borderColor: 'var(--grid-line)',
                    color: idx >= 5 ? 'var(--text-muted)' : 'var(--text-subtle)',
                    backgroundColor: idx >= 5 ? 'var(--weekend-bg)' : 'transparent',
                  }}
                >
                  {wd}
                </div>
              ))}
            </div>

            <div>
              {weeks.map((week, wIdx) => {
                const rowMinH = Math.max(92, 42 + week.maxLanes * 24);
                return (
                  <div
                    key={wIdx}
                    className="relative grid grid-cols-7 border-b last:border-b-0"
                    style={{ borderColor: 'var(--grid-line)', minHeight: `${rowMinH}px` }}
                  >
                    {week.days.map((dk, colIdx) => {
                      const isWeekend = colIdx >= 5;
                      if (!dk) {
                        return (
                          <div
                            key={`empty-${wIdx}-${colIdx}`}
                            className="border-r last:border-r-0"
                            style={{
                              borderColor: 'var(--grid-line)',
                              backgroundColor: isWeekend ? 'var(--weekend-bg)' : 'color-mix(in srgb, var(--bg) 55%, transparent)',
                            }}
                          />
                        );
                      }
                      const dayNum = Number(dk.slice(8, 10));
                      const rec = data.days[dk];
                      const log = rec?.byPerson[role];
                      const isRest = Boolean(log?.isRestDay);
                      const isActive = isDayActiveForPerson(rec, role, settings);
                      const isSelected = inspectedDay === dk;

                      return (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => setInspectedDay(dk)}
                          className="p-2 border-r last:border-r-0 text-left flex flex-col justify-start transition-colors cursor-pointer hover:bg-[var(--surface-hover)]"
                          style={{
                            borderColor: 'var(--grid-line)',
                            backgroundColor: isSelected ? 'var(--accent-soft)' : isWeekend ? 'var(--weekend-bg)' : 'transparent',
                          }}
                        >
                          <div className="flex items-center justify-between gap-1 w-full">
                            <span
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold tabular-nums"
                              style={{
                                color: isRest ? 'var(--rest)' : isSelected ? 'var(--accent)' : 'var(--text)',
                                border: isRest
                                  ? '1.5px solid var(--rest)'
                                  : isSelected
                                    ? '1.5px solid var(--accent)'
                                    : '1px solid transparent',
                              }}
                            >
                              {dayNum}
                            </span>
                            {isRest ? (
                              <Coffee className="w-3 h-3" style={{ color: 'var(--rest)' }} />
                            ) : isActive ? (
                              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                            ) : null}
                          </div>
                        </button>
                      );
                    })}

                    {/* Vientisos horizontalios savaitės juostos virš langelių */}
                    {week.ribbons.length > 0 && (
                      <div className="pointer-events-none absolute inset-x-0 top-[36px] bottom-1">
                        {week.ribbons.map((ribbon) => {
                          const style = getEventRibbonStyle(ribbon.event);
                          const leftPct = (ribbon.startCol / 7) * 100;
                          const widthPct = ((ribbon.endCol - ribbon.startCol + 1) / 7) * 100;
                          const radiusClass = `${ribbon.continuesLeft ? 'rounded-l-none border-l-0' : 'rounded-l-md'} ${
                            ribbon.continuesRight ? 'rounded-r-none border-r-0' : 'rounded-r-md'
                          }`;
                          return (
                            <button
                              key={`${ribbon.event.id}-${wIdx}`}
                              type="button"
                              onClick={() => setInspectedDay(ribbon.event.startDate)}
                              title={`${ribbon.event.title} (${formatShortLithuanianDate(ribbon.event.startDate)} – ${formatShortLithuanianDate(ribbon.event.endDate)})`}
                              className={`pointer-events-auto absolute h-[20px] px-2 border text-[11px] font-medium flex items-center gap-1.5 truncate cursor-pointer transition-all hover:brightness-110 ${radiusClass}`}
                              style={{
                                left: `calc(${leftPct}% + ${ribbon.continuesLeft ? 0 : 4}px)`,
                                width: `calc(${widthPct}% - ${(ribbon.continuesLeft ? 0 : 4) + (ribbon.continuesRight ? 0 : 4)}px)`,
                                top: `${ribbon.lane * 23}px`,
                                backgroundColor: style.bg,
                                borderColor: style.border,
                                color: style.text,
                              }}
                            >
                              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: style.border }} />
                              <span className="truncate">{ribbon.event.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {inspectedDay && (
          <div className="p-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}>
            <div>
              <p className="text-sm font-semibold">{formatLithuanianDate(inspectedDay)}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {inspectedLog
                  ? `${inspectedLog.isRestDay ? 'Poilsio diena · ' : ''}Nuotaika: ${inspectedLog.mood ?? '—'}/5 · Energija: ${inspectedLog.energy ?? '—'}/5`
                  : 'Šią dieną dar nėra įrašų.'}
              </p>
            </div>
            <button type="button" onClick={() => onOpenDateInToday(inspectedDay)} className="btn-primary text-xs shrink-0">
              Atverti Šiandienoje
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {/* Mėnesio intencija ir 3 fokusai */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="card p-5 sm:p-6 lg:col-span-6 space-y-4">
          <h3 className="font-serif-display text-2xl font-semibold">Mėnesio intencija</h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium block mb-1" style={{ color: 'var(--accent)' }}>
                Mano intencija ({getRoleDisplayName(data, role)})
              </label>
              <textarea
                rows={2}
                value={monthPlan.intentionByPerson[role]}
                onChange={(e) =>
                  updateMonth((m) => ({
                    ...m,
                    intentionByPerson: { ...m.intentionByPerson, [role]: e.target.value },
                  }))
                }
                className="input-field resize-none text-sm"
              />
            </div>
            {viewMode === 'musu' && (
              <div>
                <label className="text-xs font-medium block mb-1" style={{ color: 'var(--shared)' }}>
                  {scopeLabels.bendras} mėnesio intencija
                </label>
                <textarea
                  rows={2}
                  value={monthPlan.sharedIntention}
                  onChange={(e) => updateMonth((m) => ({ ...m, sharedIntention: e.target.value }))}
                  className="input-field resize-none text-sm"
                />
              </div>
            )}
          </div>
        </section>

        <section className="card p-5 sm:p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif-display text-2xl font-semibold">3 mėnesio fokusai</h3>
            <span
              className="px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 tabular-nums"
              style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border-strong)', color: 'var(--accent)' }}
            >
              {visibleFocuses.length} / 3
            </span>
          </div>
          <ul className="space-y-2">
            {visibleFocuses.map((f) => {
              const isShared = f.scope === 'bendras';
              return (
                <li
                  key={f.id}
                  className="flex items-center gap-3 p-3 rounded-xl border transition-colors"
                  style={{
                    backgroundColor: f.done ? (isShared ? 'var(--shared-soft)' : 'var(--accent-soft)') : 'var(--bg-elevated)',
                    borderColor: f.done ? 'var(--border-strong)' : 'var(--border)',
                    borderLeftWidth: '3px',
                    borderLeftColor: isShared ? 'var(--shared)' : 'var(--accent)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      updateMonth((m) => ({
                        ...m,
                        focuses: m.focuses.map((item) => (item.id === f.id ? { ...item, done: !item.done } : item)),
                      }))
                    }
                    className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: f.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'transparent',
                      borderColor: f.done ? (isShared ? 'var(--shared)' : 'var(--accent)') : 'var(--border-strong)',
                      color: isShared ? 'var(--shared-contrast)' : 'var(--accent-contrast)',
                    }}
                  >
                    {f.done && <Check className="w-3 h-3" />}
                  </button>
                  <span className={`flex-1 text-sm ${f.done ? 'line-through opacity-70' : ''}`}>{f.text}</span>
                  <ScopeBadge scope={f.scope} />
                  <button
                    type="button"
                    onClick={() => updateMonth((m) => ({ ...m, focuses: m.focuses.filter((item) => item.id !== f.id) }))}
                    className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
          {visibleFocuses.length < 3 && (
            <form onSubmit={handleAddMonthFocus} className="space-y-2">
              <input
                type="text"
                value={focusText}
                onChange={(e) => setFocusText(e.target.value)}
                placeholder="Pridėti mėnesio fokusą..."
                className="input-field"
              />
              <div className="flex items-center justify-between gap-2">
                <ScopeSelector value={focusScope} onChange={setFocusScope} compact />
                <button type="submit" disabled={!focusText.trim()} className="btn-primary shrink-0">
                  <Plus className="w-4 h-4" />
                  Pridėti
                </button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Laisvai stumdoma Vizijų lenta + Nuotraukų juosta */}
      <section className="card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold flex items-center gap-2">
              <Camera className="w-5 h-5" style={{ color: 'var(--accent)' }} />
              Vizijų lenta ir nuotraukų juosta
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {galleryMode === 'lenta'
                ? 'Tempkite nuotraukas ir mintis pele arba pirštu · Keiskite dydį, kampą arba atverkite per visą ekraną.'
                : 'Šio mėnesio akimirkų ir užrašų juosta.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg p-0.5 border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={() => setGalleryMode('lenta')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: galleryMode === 'lenta' ? 'var(--surface-hover)' : 'transparent',
                  color: galleryMode === 'lenta' ? 'var(--text)' : 'var(--text-muted)',
                }}
              >
                <Layers className="w-3.5 h-3.5" />
                Vizijų lenta
              </button>
              <button
                type="button"
                onClick={() => setGalleryMode('juosta')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: galleryMode === 'juosta' ? 'var(--surface-hover)' : 'transparent',
                  color: galleryMode === 'juosta' ? 'var(--text)' : 'var(--text-muted)',
                }}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Juosta
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setNoteFormOpen((o) => !o);
                setPhotoFormOpen(false);
              }}
              className="btn-ghost text-xs"
            >
              <StickyNote className="w-3.5 h-3.5" />
              Pridėti mintį
            </button>
            <button
              type="button"
              onClick={() => {
                setPhotoFormOpen((o) => !o);
                setNoteFormOpen(false);
              }}
              className="btn-primary text-xs"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Pridėti nuotrauką
            </button>
          </div>
        </div>

        {noteFormOpen && (
          <form onSubmit={handleAddNoteCard} className="card-soft p-4 space-y-3 animate-fade-in">
            <input
              type="text"
              value={noteCardText}
              onChange={(e) => setNoteCardText(e.target.value)}
              placeholder="Trumpa minties kortelė..."
              className="input-field"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNoteFormOpen(false)} className="btn-ghost text-xs">
                Atšaukti
              </button>
              <button type="submit" disabled={!noteCardText.trim()} className="btn-primary text-xs">
                Pridėti
              </button>
            </div>
          </form>
        )}

        {photoFormOpen && (
          <form onSubmit={handleAddPhoto} className="card-soft p-4 space-y-3 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="file" accept="image/*" onChange={handleFileUpload} className="input-field !py-1.5 text-xs" />
              <input
                type="url"
                value={photoUrlInput.startsWith('data:') ? '' : photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                placeholder="Arba nuotraukos nuoroda https://..."
                className="input-field text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <input
                type="text"
                value={photoCaption}
                onChange={(e) => setPhotoCaption(e.target.value)}
                placeholder="Prierašas..."
                className="input-field text-sm"
              />
              <input
                type="date"
                min={toDateKey(selectedYear, selectedMonth, 1)}
                max={toDateKey(selectedYear, selectedMonth, daysInMonth)}
                value={photoDate}
                onChange={(e) => setPhotoDate(e.target.value)}
                className="input-field text-sm"
              />
              <div className="flex items-center justify-between gap-2">
                <ScopeSelector value={photoScope} onChange={setPhotoScope} compact />
                <button type="submit" className="btn-primary text-xs shrink-0">
                  Išsaugoti
                </button>
              </div>
            </div>
            {photoError && (
              <p className="text-xs" style={{ color: 'var(--danger)' }}>
                {photoError}
              </p>
            )}
          </form>
        )}

        {galleryMode === 'juosta' ? (
          visiblePhotos.length === 0 ? (
            <div className="card-soft p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Šiam mėnesiui nuotraukų dar nėra. Pridėkite pirmą akimirką viršuje.
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
              {visiblePhotos.map((photo) => (
                <figure
                  key={photo.id}
                  className="w-64 sm:w-72 shrink-0 snap-start rounded-xl overflow-hidden border card-interactive"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
                >
                  {photo.isNoteCard || !photo.imageUrl ? (
                    <div className="aspect-[3/2] p-5 flex items-center justify-center text-center font-sans not-italic text-base font-semibold leading-relaxed">
                      „{photo.caption}“
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLightboxPhoto({ imageUrl: photo.imageUrl, caption: photo.caption, date: photo.date })}
                      className="block w-full aspect-[3/2] overflow-hidden cursor-pointer"
                    >
                      <img src={photo.imageUrl} alt={photo.caption} className="w-full h-full object-cover transition-transform duration-300 hover:scale-105" />
                    </button>
                  )}
                  <figcaption className="p-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">{photo.caption}</p>
                      <button
                        type="button"
                        onClick={() => updateMonth((m) => ({ ...m, photos: m.photos.filter((p) => p.id !== photo.id) }))}
                        className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span style={{ color: 'var(--text-subtle)' }}>{formatShortLithuanianDate(photo.date)}</span>
                      <ScopeBadge scope={photo.scope} />
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          )
        ) : (
          renderVisionCanvas(false)
        )}
      </section>

      {/* Pilno ekrano interaktyvi Vizijų lenta */}
      {boardFullscreen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex flex-col justify-center p-4 sm:p-6 animate-fade-in"
            style={{ backgroundColor: 'rgba(5, 6, 9, 0.94)', backdropFilter: 'blur(12px)' }}
            onClick={() => setBoardFullscreen(false)}
          >
            <div className="w-full max-w-6xl mx-auto space-y-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--accent)' }}>
                    Vizijų lenta · 2027
                  </p>
                  <h3 className="font-serif-display text-3xl font-semibold leading-none mt-0.5">
                    {MONTHS_LT[selectedMonth - 1]}
                  </h3>
                </div>
                <button type="button" onClick={() => setBoardFullscreen(false)} className="btn-ghost !p-2" aria-label="Uždaryti pilną ekraną">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderVisionCanvas(true)}
            </div>
          </div>,
          document.body
        )}

      {/* Nuotraukos peržiūra */}
      {lightboxPhoto &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
            style={{ backgroundColor: 'rgba(4, 5, 8, 0.9)', backdropFilter: 'blur(8px)' }}
            onClick={() => setLightboxPhoto(null)}
          >
            <div className="card max-w-2xl w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <img src={lightboxPhoto.imageUrl} alt={lightboxPhoto.caption} className="w-full max-h-[70dvh] object-contain bg-black/50" />
              <div className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">{lightboxPhoto.caption}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {formatLithuanianDate(lightboxPhoto.date)}
                  </p>
                </div>
                <button type="button" onClick={() => setLightboxPhoto(null)} className="btn-ghost !p-2" aria-label="Uždaryti nuotrauką">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
