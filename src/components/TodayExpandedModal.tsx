import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Bell,
  Check,
  Droplets,
  Flame,
  ImagePlus,
  Moon,
  Plus,
  Quote,
  RefreshCw,
  Sparkles,
  Sun,
  Sunrise,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppData,
  DailyTask,
  EveningPace,
  MonthPhoto,
  PersonDayLog,
  PersonRole,
  TaskPriority,
  TimeSlotId,
  ViewMode,
  VisibilityScope,
} from '../types';
import { formatLithuanianDate, formatShortLithuanianDate, MAX_DATE_KEY } from '../lib/dates2027';
import { createId } from '../lib/storage';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { ScopeBadge, ScopeSelector, useScopeLabels } from './ScopeBadge';

export type ExpandedCardId =
  | 'timeFrames'
  | 'progress'
  | 'focuses'
  | 'habits'
  | 'vision'
  | 'quote'
  | 'evening'
  | null;

interface TodayExpandedModalProps {
  cardId: ExpandedCardId;
  onClose: () => void;
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  selectedDate: string;
  selectedMonth: number;
  log: PersonDayLog;
  visibleTasks: DailyTask[];
  allTodayTasks: DailyTask[];
  autoQuotes: { text: string; author: string }[];
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onUpdatePersonLog: (updater: (prev: PersonDayLog) => PersonDayLog) => void;
  onToggleTask: (task: DailyTask) => void;
  onDeleteTask: (task: DailyTask) => void;
  onCyclePriority: (task: DailyTask) => void;
  onAddTask: (payload: {
    text: string;
    timeSlot: TimeSlotId;
    reminderTime?: string;
    priority?: TaskPriority;
    scope: VisibilityScope;
  }) => void;
  onMoveUndoneToTomorrow: () => void;
  onCompressImage: (file: File) => Promise<string>;
}

const CARD_META: Record<Exclude<ExpandedCardId, null>, { title: string; subtitle: string }> = {
  timeFrames: {
    title: 'Šiandiena · Dienos planas',
    subtitle: 'Pilnas dienos užduočių, skubumo ir priminimų valdymas.',
  },
  progress: {
    title: 'Šiandienos progresas',
    subtitle: 'Išsami dienos progreso apžvalga pagal „Aš“, „Mūsų“ ir laiko langus.',
  },
  focuses: {
    title: 'Dienos fokusai',
    subtitle: 'Iki 3 pagrindinių dienos krypčių be spaudimo.',
  },
  habits: {
    title: 'Įpročių formavimas',
    subtitle: 'Kasdienių įpročių sąrašas, vandens sekimas ir naujų įpročių kūrimas.',
  },
  vision: {
    title: 'Vizijų lenta',
    subtitle: 'Peržiūrėkite, įkelkite, pervadinkite arba ištrinkite savo vizijų nuotraukas.',
  },
  quote: {
    title: 'Dienos citatos ir mintys',
    subtitle: 'Automatinės motyvacinės citatos ir jūsų asmeninės bei bendros mintys.',
  },
  evening: {
    title: 'Vakarinė dienos apžvalga',
    subtitle: 'Ramus dienos užbaigimas ir neįvykdytų užduočių perkėlimas į rytojų.',
  },
};

export function TodayExpandedModal({
  cardId,
  onClose,
  data,
  role,
  viewMode,
  onChangeViewMode,
  selectedDate,
  selectedMonth,
  log,
  visibleTasks,
  allTodayTasks,
  autoQuotes,
  onUpdateData,
  onUpdatePersonLog,
  onToggleTask,
  onDeleteTask,
  onCyclePriority,
  onAddTask,
  onMoveUndoneToTomorrow,
  onCompressImage,
}: TodayExpandedModalProps) {
  const scopeLabels = useScopeLabels();
  const [visionCaption, setVisionCaption] = useState('');
  const [visionUrl, setVisionUrl] = useState('');
  const [visionScope, setVisionScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');
  const [previewPhoto, setPreviewPhoto] = useState<MonthPhoto | null>(null);

  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskSlot, setNewTaskSlot] = useState<TimeSlotId>('rytas');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('normal');
  const [newTaskReminder, setNewTaskReminder] = useState('');
  const [newTaskScope, setNewTaskScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  const [newFocusText, setNewFocusText] = useState('');
  const [newHabitText, setNewHabitText] = useState('');
  const [newHabitScope, setNewHabitScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  const [newQuoteText, setNewQuoteText] = useState('');
  const [newQuoteAuthor, setNewQuoteAuthor] = useState('');
  const [newQuoteScope, setNewQuoteScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  useMobileBackClose(Boolean(cardId), () => {
    if (previewPhoto) setPreviewPhoto(null);
    else onClose();
  });

  useEffect(() => {
    if (!cardId) return;
    const defaultScope: VisibilityScope = viewMode === 'musu' ? 'bendras' : 'as';
    setVisionScope(defaultScope);
    setNewTaskScope(defaultScope);
    setNewHabitScope(defaultScope);
    setNewQuoteScope(defaultScope);
    setPreviewPhoto(null);
  }, [cardId, viewMode]);

  useEffect(() => {
    if (!cardId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (previewPhoto) setPreviewPhoto(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [cardId, onClose, previewPhoto]);

  if (!cardId) return null;

  const meta = CARD_META[cardId];

  // Visos 2027 m. vizijų nuotraukos (pagal Aš / Mūsų)
  const allVisionPhotos: { month: number; photo: MonthPhoto }[] = [];
  for (let m = 1; m <= 12; m++) {
    const photos = data.months[m]?.photos ?? [];
    for (const p of photos) {
      if (p.isNoteCard || !p.imageUrl) continue;
      const allowed =
        viewMode === 'as'
          ? p.scope === 'as' && p.owner === role
          : (p.scope === 'as' && p.owner === role) || p.scope === 'bendras';
      if (allowed) allVisionPhotos.push({ month: m, photo: p });
    }
  }

  const handleDeletePhoto = (month: number, photoId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [month]: {
          ...prev.months[month],
          photos: prev.months[month].photos.filter((p) => p.id !== photoId),
        },
      },
    }));
    if (previewPhoto?.id === photoId) setPreviewPhoto(null);
  };

  const handleUpdatePhotoCaption = (month: number, photoId: string, caption: string) => {
    onUpdateData((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [month]: {
          ...prev.months[month],
          photos: prev.months[month].photos.map((p) => (p.id === photoId ? { ...p, caption } : p)),
        },
      },
    }));
  };

  const handleTogglePhotoScope = (month: number, photoId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [month]: {
          ...prev.months[month],
          photos: prev.months[month].photos.map((p) =>
            p.id === photoId ? { ...p, scope: p.scope === 'as' ? 'bendras' : 'as' } : p
          ),
        },
      },
    }));
  };

  const handleAddVisionPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visionUrl.trim()) return;
    const newPhoto: MonthPhoto = {
      id: createId('ph'),
      caption: visionCaption.trim() || 'Vizijos akimirka',
      date: selectedDate,
      imageUrl: visionUrl.trim(),
      owner: role,
      scope: visionScope,
    };
    onUpdateData((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [selectedMonth]: {
          ...prev.months[selectedMonth],
          photos: [newPhoto, ...prev.months[selectedMonth].photos],
        },
      },
    }));
    if (visionScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setVisionCaption('');
    setVisionUrl('');
  };

  // Progreso skaičiai (atskirai Mano ir atskirai Mūsų)
  const myTasks = allTodayTasks.filter((t) => t.scope === 'as' && t.owner === role);
  const myDone = myTasks.filter((t) => t.done).length;
  const myPct = myTasks.length === 0 ? 0 : Math.round((myDone / myTasks.length) * 100);

  const sharedOnlyTasks = allTodayTasks.filter((t) => t.scope === 'bendras');
  const sharedDone = sharedOnlyTasks.filter((t) => t.done).length;
  const sharedPct = sharedOnlyTasks.length === 0 ? 0 : Math.round((sharedDone / sharedOnlyTasks.length) * 100);
  const activeProgressTasks = viewMode === 'musu' ? sharedOnlyTasks : myTasks;

  const visibleHabits = (data.habits ?? []).filter((h) =>
    viewMode === 'as' ? h.scope === 'as' && h.owner === role : (h.scope === 'as' && h.owner === role) || h.scope === 'bendras'
  );
  const waterLiters = log.waterLiters ?? 0;
  const habitsDoneMap = log.habitsDone ?? {};

  const visibleCustomQuotes = (data.customQuotes ?? []).filter((q) =>
    viewMode === 'as' ? q.scope === 'as' && q.owner === role : (q.scope === 'as' && q.owner === role) || q.scope === 'bendras'
  );

  const undoneTasks = visibleTasks.filter((t) => !t.done);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-2 sm:p-6 animate-fade-in"
      style={{ backgroundColor: 'rgba(7, 11, 20, 0.80)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
    >
      <div
        className="card w-full sm:w-[94vw] max-w-5xl max-h-[92dvh] sm:max-h-[88dvh] flex flex-col overflow-hidden"
        style={{ borderColor: 'var(--border-strong)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Viršutinė modalo antraštė */}
        <div className="px-4 sm:px-7 py-3.5 sm:py-5 border-b flex items-start justify-between gap-3 shrink-0" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}>
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] font-semibold" style={{ color: viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)' }}>
              {formatLithuanianDate(selectedDate)} · {viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}
            </p>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold mt-0.5">{meta.title}</h2>
            <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {meta.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 sm:w-auto sm:h-auto sm:p-2 rounded-xl border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] active:scale-95 shrink-0"
            style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            aria-label="Uždaryti langą"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Slenkamas pagrindinis turinys */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-7 space-y-5 sm:space-y-6 pb-safe">
          {/* 1. VIZIJŲ LENTA (pilnas valdymas: įkelti, peržiūrėti, pervadinti, keisti Aš/Mūsų, ištrinti) */}
          {cardId === 'vision' && (
            <div className="space-y-6">
              <form
                onSubmit={handleAddVisionPhoto}
                className="p-4 rounded-2xl border space-y-3"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                  <ImagePlus className="w-4 h-4" />
                  Įkelti naują vizijos nuotrauką
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        const dataUrl = await onCompressImage(f);
                        setVisionUrl(dataUrl);
                        if (!visionCaption.trim()) setVisionCaption(f.name.replace(/\.[^.]+$/, ''));
                      } catch {
                        // ignore
                      }
                    }}
                    className="input-field !py-1.5 text-xs"
                  />
                  <input
                    type="url"
                    value={visionUrl.startsWith('data:') ? '' : visionUrl}
                    onChange={(e) => setVisionUrl(e.target.value)}
                    placeholder="Arba nuotraukos nuoroda https://..."
                    className="input-field text-xs"
                  />
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <input
                    type="text"
                    value={visionCaption}
                    onChange={(e) => setVisionCaption(e.target.value)}
                    placeholder="Vizijos pavadinimas (pvz., Mūsų namai 2027, Kelionė į kalnus)..."
                    className="input-field flex-1 text-sm"
                  />
                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <ScopeSelector value={visionScope} onChange={setVisionScope} compact />
                    <button type="submit" disabled={!visionUrl.trim()} className="btn-primary text-xs shrink-0">
                      <Plus className="w-4 h-4" />
                      Įkelti
                    </button>
                  </div>
                </div>
              </form>

              {previewPhoto && (
                <div className="p-4 rounded-2xl border space-y-3 animate-fade-in" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--accent)' }}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{previewPhoto.caption}</span>
                    <button type="button" onClick={() => setPreviewPhoto(null)} className="btn-ghost !py-1 !px-2 text-xs">
                      Uždaryti peržiūrą
                    </button>
                  </div>
                  <img src={previewPhoto.imageUrl} alt={previewPhoto.caption} className="w-full max-h-[42dvh] object-contain rounded-xl bg-black/30" />
                </div>
              )}

              {allVisionPhotos.length === 0 ? (
                <div className="p-10 rounded-2xl border border-dashed text-center text-sm" style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}>
                  Kol kas nėra įkeltų vizijų nuotraukų. Įkelkite pirmą viršuje!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {allVisionPhotos.map(({ month, photo }) => (
                    <div
                      key={photo.id}
                      className="rounded-2xl border overflow-hidden flex flex-col"
                      style={{
                        backgroundColor: 'var(--bg-elevated)',
                        borderColor: photo.scope === 'bendras' ? 'color-mix(in srgb, var(--shared) 45%, var(--border))' : 'var(--border)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto(photo)}
                        className="w-full aspect-[4/3] overflow-hidden cursor-pointer bg-black/20"
                      >
                        <img
                          src={photo.imageUrl}
                          alt={photo.caption}
                          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                        />
                      </button>
                      <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                        <input
                          type="text"
                          value={photo.caption}
                          onChange={(e) => handleUpdatePhotoCaption(month, photo.id, e.target.value)}
                          className="input-field !py-1.5 text-xs font-medium"
                          aria-label="Nuotraukos pavadinimas"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleTogglePhotoScope(month, photo.id)}
                              className="cursor-pointer"
                              title="Spustelėkite pakeisti tarp Aš ir Mūsų"
                            >
                              <ScopeBadge scope={photo.scope} />
                            </button>
                            <span className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                              {formatShortLithuanianDate(photo.date)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeletePhoto(month, photo.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer hover:brightness-110"
                            style={{ backgroundColor: 'var(--danger-soft)', borderColor: 'var(--danger)', color: 'var(--danger)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Ištrinti
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. LAIKO LANGAI (platus 3 stulpelių vaizdas) */}
          {cardId === 'timeFrames' && (
            <div className="space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTaskText.trim()) return;
                  onAddTask({
                    text: newTaskText,
                    timeSlot: newTaskSlot,
                    priority: newTaskPriority,
                    reminderTime: newTaskReminder || undefined,
                    scope: newTaskScope,
                  });
                  setNewTaskText('');
                  setNewTaskReminder('');
                  setNewTaskPriority('normal');
                }}
                className="p-4 rounded-2xl border space-y-3"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={newTaskText}
                    onChange={(e) => setNewTaskText(e.target.value)}
                    placeholder="Naujos užduoties pavadinimas..."
                    className="input-field md:col-span-5"
                  />
                  <select
                    value={newTaskSlot}
                    onChange={(e) => setNewTaskSlot(e.target.value as TimeSlotId)}
                    className="input-field md:col-span-2 text-xs"
                  >
                    <option value="rytas">Rytas</option>
                    <option value="diena">Diena</option>
                    <option value="vakaras">Vakaras</option>
                  </select>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                    className="input-field md:col-span-2 text-xs"
                  >
                    <option value="normal">Įprasta</option>
                    <option value="butina">Būtina</option>
                    <option value="skubu">Labai skubu</option>
                  </select>
                  <label className="md:col-span-3 flex items-center gap-1.5 input-field !py-1.5 text-xs">
                    <Bell className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                    <input
                      type="time"
                      value={newTaskReminder}
                      onChange={(e) => setNewTaskReminder(e.target.value)}
                      className="bg-transparent outline-none flex-1 text-xs"
                      title="Priminimo laikas"
                    />
                  </label>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <ScopeSelector value={newTaskScope} onChange={setNewTaskScope} compact />
                  <button type="submit" disabled={!newTaskText.trim()} className="btn-primary text-xs">
                    <Plus className="w-4 h-4" />
                    Pridėti užduotį
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {(
                  [
                    { id: 'rytas', title: 'Rytas', range: '06:00 – 12:00', icon: Sunrise, bg: 'var(--slot-rytas)' },
                    { id: 'diena', title: 'Diena', range: '12:00 – 18:00', icon: Sun, bg: 'var(--slot-diena)' },
                    { id: 'vakaras', title: 'Vakaras', range: '18:00 – 22:30', icon: Moon, bg: 'var(--slot-vakaras)' },
                  ] as const
                ).map((slot) => {
                  const Icon = slot.icon;
                  const tasks = visibleTasks.filter((t) => (t.timeSlot ?? 'diena') === slot.id);
                  return (
                    <div key={slot.id} className="rounded-2xl border p-4 space-y-3" style={{ background: slot.bg, borderColor: 'var(--border)' }}>
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4" style={{ color: slot.id === 'vakaras' ? 'var(--shared)' : 'var(--accent)' }} />
                        <span className="text-[13px] font-extrabold uppercase tracking-wider">{slot.title}</span>
                        <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                          ({slot.range})
                        </span>
                      </div>
                      {tasks.length === 0 ? (
                        <p className="text-xs italic" style={{ color: 'var(--text-subtle)' }}>
                          Laisvas laiko langas
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {tasks.map((task) => (
                            <li
                              key={task.id}
                              className="p-2.5 rounded-xl border space-y-1.5"
                              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
                            >
                              <div className="flex items-start gap-2">
                                <button
                                  type="button"
                                  onClick={() => onToggleTask(task)}
                                  className="w-4 h-4 mt-0.5 rounded border flex items-center justify-center shrink-0 cursor-pointer"
                                  style={{
                                    backgroundColor: task.done ? 'var(--rest)' : 'transparent',
                                    borderColor: task.done ? 'var(--rest)' : 'var(--border-strong)',
                                    color: task.done ? 'var(--accent-contrast)' : 'var(--text-muted)',
                                  }}
                                >
                                  {task.done && <Check className="w-3 h-3" />}
                                </button>
                                <span className={`flex-1 text-xs font-medium ${task.done ? 'line-through opacity-55' : ''}`}>
                                  {task.text}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onDeleteTask(task)}
                                  className="p-0.5 opacity-65 hover:opacity-100 cursor-pointer"
                                  style={{ color: 'var(--danger)' }}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                                <div className="flex items-center gap-1.5">
                                  <ScopeBadge scope={task.scope} />
                                  {task.reminderTime && (
                                    <span className="inline-flex items-center gap-1 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                                      <Bell className="w-3 h-3" />
                                      {task.reminderTime}
                                    </span>
                                  )}
                                </div>
                                {!task.done && (
                                  <button
                                    type="button"
                                    onClick={() => onCyclePriority(task)}
                                    className="px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer"
                                    style={{
                                      backgroundColor:
                                        task.priority === 'skubu'
                                          ? 'var(--danger-soft)'
                                          : task.priority === 'butina'
                                            ? 'var(--accent-soft)'
                                            : 'var(--bg-elevated)',
                                      borderColor:
                                        task.priority === 'skubu'
                                          ? 'var(--danger)'
                                          : task.priority === 'butina'
                                            ? 'var(--accent)'
                                            : 'var(--border)',
                                      color:
                                        task.priority === 'skubu'
                                          ? 'var(--danger)'
                                          : task.priority === 'butina'
                                            ? 'var(--accent)'
                                            : 'var(--text-muted)',
                                    }}
                                  >
                                    {task.priority === 'skubu' ? 'Labai skubu' : task.priority === 'butina' ? 'Būtina' : 'Įprasta'}
                                  </button>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. ŠIANDIENOS PROGRESAS */}
          {cardId === 'progress' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--accent)' }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                      {scopeLabels.as} progresas
                    </span>
                    <span className="text-2xl font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                      {myPct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-soft)' }}>
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${myPct}%`, backgroundColor: 'var(--accent)' }} />
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Atlikta <strong>{myDone}</strong> iš <strong>{myTasks.length}</strong> asmeninių užduočių.
                  </p>
                </div>

                <div className="p-5 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--shared)' }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--shared)' }}>
                      {scopeLabels.bendras} progresas
                    </span>
                    <span className="text-2xl font-bold tabular-nums" style={{ color: 'var(--shared)' }}>
                      {sharedPct}%
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--surface-soft)' }}>
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${sharedPct}%`, backgroundColor: 'var(--shared)' }} />
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Atlikta <strong>{sharedDone}</strong> iš <strong>{sharedOnlyTasks.length}</strong> bendrų užduočių.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    { id: 'rytas', label: 'Rytas' },
                    { id: 'diena', label: 'Diena' },
                    { id: 'vakaras', label: 'Vakaras' },
                  ] as const
                ).map((s) => {
                  const list = activeProgressTasks.filter((t) => (t.timeSlot ?? 'diena') === s.id);
                  const done = list.filter((t) => t.done).length;
                  const pct = list.length === 0 ? 0 : Math.round((done / list.length) * 100);
                  return (
                    <div key={s.id} className="p-4 rounded-xl border space-y-2" style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{s.label}</span>
                        <span className="tabular-nums">{done} / {list.length}</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: 'var(--rest)' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. DIENOS FOKUSAI */}
          {cardId === 'focuses' && (
            <div className="space-y-4">
              {log.focuses.length < 3 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newFocusText.trim()) return;
                    onUpdatePersonLog((prev) => ({
                      ...prev,
                      focuses: [...prev.focuses, { id: createId('foc'), text: newFocusText.trim(), done: false, owner: role }],
                    }));
                    setNewFocusText('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={newFocusText}
                    onChange={(e) => setNewFocusText(e.target.value)}
                    placeholder="Pridėti svarbiausią dienos fokusą (iki 3)..."
                    className="input-field"
                  />
                  <button type="submit" disabled={!newFocusText.trim()} className="btn-primary shrink-0">
                    <Plus className="w-4 h-4" />
                    Pridėti
                  </button>
                </form>
              )}
              <ul className="space-y-2.5">
                {log.focuses.map((f, idx) => (
                  <li key={f.id} className="p-4 rounded-2xl border flex items-center gap-3" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePersonLog((prev) => ({
                          ...prev,
                          focuses: prev.focuses.map((item) => (item.id === f.id ? { ...item, done: !item.done } : item)),
                        }))
                      }
                      className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: f.done ? 'var(--rest)' : 'transparent',
                        borderColor: f.done ? 'var(--rest)' : 'var(--border-strong)',
                        color: f.done ? 'var(--accent-contrast)' : 'var(--text-muted)',
                      }}
                    >
                      {f.done ? <Check className="w-3.5 h-3.5" /> : <span className="text-xs font-bold">{idx + 1}</span>}
                    </button>
                    <input
                      type="text"
                      value={f.text}
                      onChange={(e) =>
                        onUpdatePersonLog((prev) => ({
                          ...prev,
                          focuses: prev.focuses.map((item) => (item.id === f.id ? { ...item, text: e.target.value } : item)),
                        }))
                      }
                      className={`flex-1 bg-transparent outline-none text-sm font-medium ${f.done ? 'line-through opacity-55' : ''}`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePersonLog((prev) => ({
                          ...prev,
                          focuses: prev.focuses.filter((item) => item.id !== f.id),
                        }))
                      }
                      className="p-1.5 rounded-lg cursor-pointer"
                      style={{ color: 'var(--danger)' }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 5. ĮPROČIŲ FORMAVIMAS */}
          {cardId === 'habits' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newHabitText.trim()) return;
                  onUpdateData((prev) => ({
                    ...prev,
                    habits: [...(prev.habits ?? []), { id: createId('hab'), title: newHabitText.trim(), scope: newHabitScope, owner: role, streakDays: 1 }],
                  }));
                  if (newHabitScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
                  setNewHabitText('');
                }}
                className="p-4 rounded-2xl border flex flex-col sm:flex-row gap-2.5"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
              >
                <input
                  type="text"
                  value={newHabitText}
                  onChange={(e) => setNewHabitText(e.target.value)}
                  placeholder="Naujas kasdienis įprotis..."
                  className="input-field flex-1"
                />
                <div className="flex items-center justify-between sm:justify-end gap-2">
                  <ScopeSelector value={newHabitScope} onChange={setNewHabitScope} compact />
                  <button type="submit" disabled={!newHabitText.trim()} className="btn-primary text-xs shrink-0">
                    <Plus className="w-4 h-4" />
                    Pridėti
                  </button>
                </div>
              </form>

              <ul className="space-y-2.5">
                {visibleHabits.map((h) => {
                  const targetL = h.waterTargetL ?? 2;
                  const done = h.isWater ? waterLiters >= targetL : Boolean(habitsDoneMap[h.id]);
                  return (
                    <li key={h.id} className="p-4 rounded-2xl border flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (h.isWater) {
                              onUpdatePersonLog((prev) => ({
                                ...prev,
                                waterLiters: waterLiters >= targetL ? 0 : Math.min(targetL, Math.round((waterLiters + 0.25) * 100) / 100),
                              }));
                            } else {
                              onUpdatePersonLog((prev) => ({
                                ...prev,
                                habitsDone: { ...(prev.habitsDone ?? {}), [h.id]: !habitsDoneMap[h.id] },
                              }));
                            }
                          }}
                          className="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer"
                          style={{
                            backgroundColor: done ? 'var(--rest)' : 'transparent',
                            borderColor: done ? 'var(--rest)' : 'var(--border-strong)',
                            color: done ? 'var(--accent-contrast)' : 'var(--text-muted)',
                          }}
                        >
                          {done && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <span className="text-sm font-medium truncate">
                          {h.title} {h.isWater && <strong style={{ color: 'var(--accent)' }}>· {waterLiters}L</strong>}
                        </span>
                        <ScopeBadge scope={h.scope} />
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {h.isWater ? (
                          <span className="inline-flex items-center gap-1 text-xs" style={{ color: '#60a5fa' }}>
                            <Droplets className="w-4 h-4" />
                            Tikslas {targetL}L
                          </span>
                        ) : h.streakDays ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: '#f59e0b' }}>
                            <Flame className="w-3.5 h-3.5" />
                            {h.streakDays} d.
                          </span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onUpdateData((prev) => ({ ...prev, habits: (prev.habits ?? []).filter((x) => x.id !== h.id) }))}
                          className="p-1.5 rounded-lg cursor-pointer"
                          style={{ color: 'var(--danger)' }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* 6. DIENOS CITATOS IR MINTYS */}
          {cardId === 'quote' && (
            <div className="space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newQuoteText.trim()) return;
                  onUpdateData((prev) => ({
                    ...prev,
                    customQuotes: [
                      {
                        id: createId('qt'),
                        text: newQuoteText.trim(),
                        author: newQuoteAuthor.trim() || (newQuoteScope === 'bendras' ? `${scopeLabels.bendras} mintis` : `${scopeLabels.as} mintis`),
                        scope: newQuoteScope,
                        owner: role,
                      },
                      ...(prev.customQuotes ?? []),
                    ],
                  }));
                  if (newQuoteScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
                  setNewQuoteText('');
                  setNewQuoteAuthor('');
                }}
                className="p-4 rounded-2xl border space-y-3"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
              >
                <textarea
                  rows={2}
                  value={newQuoteText}
                  onChange={(e) => setNewQuoteText(e.target.value)}
                  placeholder="Pridėkite savo motyvacinę citatą arba mintį..."
                  className="input-field resize-none text-sm"
                />
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                  <input
                    type="text"
                    value={newQuoteAuthor}
                    onChange={(e) => setNewQuoteAuthor(e.target.value)}
                    placeholder="Autorius arba pastaba (nebūtina)"
                    className="input-field flex-1 text-xs"
                  />
                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <ScopeSelector value={newQuoteScope} onChange={setNewQuoteScope} compact />
                    <button type="submit" disabled={!newQuoteText.trim()} className="btn-primary text-xs shrink-0">
                      <Plus className="w-4 h-4" />
                      Išsaugoti
                    </button>
                  </div>
                </div>
              </form>

              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                  Jūsų įkeltos mintys ir citatos ({visibleCustomQuotes.length})
                </h4>
                {visibleCustomQuotes.length === 0 ? (
                  <p className="text-xs italic" style={{ color: 'var(--text-subtle)' }}>
                    Dar neįkėlėte savo citatų – pridėkite pirmą viršuje.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {visibleCustomQuotes.map((q) => (
                      <div key={q.id} className="p-4 rounded-2xl border space-y-2" style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}>
                        <div className="flex items-start justify-between gap-2">
                          <ScopeBadge scope={q.scope} />
                          <button
                            type="button"
                            onClick={() => onUpdateData((prev) => ({ ...prev, customQuotes: (prev.customQuotes ?? []).filter((x) => x.id !== q.id) }))}
                            className="p-1 cursor-pointer"
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="font-sans not-italic text-[15px] sm:text-base font-semibold leading-relaxed tracking-[-0.01em]">„{q.text}“</p>
                        <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                          — {q.author}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                  <Quote className="w-3.5 h-3.5" />
                  Automatinės dienos citatos ({autoQuotes.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {autoQuotes.map((q, i) => (
                    <div key={i} className="p-3.5 rounded-xl border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
                      <p className="font-sans not-italic text-sm font-medium leading-relaxed">„{q.text}“</p>
                      <p className="text-xs font-semibold mt-1.5" style={{ color: 'var(--text-muted)' }}>
                        — {q.author}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 7. VAKARINĖ DIENOS APŽVALGA */}
          {cardId === 'evening' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Kaip praėjo diena?
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'ramiai', label: 'Ramiai' },
                      { id: 'produktyviai', label: 'Produktyviai' },
                      { id: 'intensyviai', label: 'Intensyviai' },
                    ] as { id: EveningPace; label: string }[]
                  ).map((opt) => {
                    const active = log.eveningPace === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdatePersonLog((prev) => ({ ...prev, eveningPace: opt.id }))}
                        className="py-3 px-4 rounded-xl border text-sm font-semibold cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                          color: active ? 'var(--accent)' : 'var(--text-muted)',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
                  Kas šiandien pavyko geriausiai?
                </label>
                <textarea
                  rows={3}
                  value={log.eveningBestWin ?? ''}
                  onChange={(e) => onUpdatePersonLog((prev) => ({ ...prev, eveningBestWin: e.target.value }))}
                  placeholder="Aprašykite, kuo šiandien džiaugiatės..."
                  className="input-field resize-none text-sm"
                />
              </div>

              <div className="p-4 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">Neįvykdytos užduotys ({undoneTasks.length})</span>
                  {undoneTasks.length > 0 && selectedDate < MAX_DATE_KEY && (
                    <button type="button" onClick={onMoveUndoneToTomorrow} className="btn-primary text-xs">
                      Perkelti visas į rytojų
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {undoneTasks.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--rest)' }}>
                    Visos šiandienos užduotys užbaigtos!
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {undoneTasks.map((t) => (
                      <li key={t.id} className="flex items-center justify-between gap-2 text-xs py-1">
                        <span>• {t.text}</span>
                        <ScopeBadge scope={t.scope} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onUpdatePersonLog((prev) => ({ ...prev, eveningCompleted: !prev.eveningCompleted }));
                  }}
                  className="btn-primary"
                >
                  <Check className="w-4 h-4" />
                  {log.eveningCompleted ? 'Dienos apžvalga užbaigta' : 'Užbaigti dienos apžvalgą'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Apatinė modalo juosta */}
        <div className="px-5 sm:px-7 py-3 border-t flex items-center justify-between text-xs shrink-0" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-elevated)' }}>
          <span className="flex items-center gap-1.5" style={{ color: 'var(--text-subtle)' }}>
            {cardId === 'focuses' ? <Target className="w-3.5 h-3.5" /> : cardId === 'quote' ? <RefreshCw className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
            Pakeitimai išsaugomi automatiškai
          </span>
          <button type="button" onClick={onClose} className="btn-ghost !py-1.5 !px-3.5 text-xs">
            Uždaryti
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
