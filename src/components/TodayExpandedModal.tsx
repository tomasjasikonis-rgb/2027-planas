import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { RefreshCw, Sparkles, Target, X } from 'lucide-react';
import {
  AppData,
  DailyTask,
  MonthPhoto,
  PersonDayLog,
  PersonRole,
  RecurringTaskRule,
  TaskPriority,
  TimeSlotId,
  ViewMode,
  VisibilityScope,
} from '../types';
import { formatLithuanianDate } from '../lib/dates2027';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { useScopeLabels } from './ScopeBadge';
import type { AddRecurringTaskPayload } from '../sections/today/TodayTasksCard';
import { ExpandedVisionPanel } from './today-expanded/ExpandedVisionPanel';
import { ExpandedProgressPanel, ExpandedTasksPanel } from './today-expanded/ExpandedTasksAndProgressPanels';
import { ExpandedFocusesPanel, ExpandedHabitsPanel } from './today-expanded/ExpandedFocusAndHabitsPanels';
import { ExpandedEveningPanel, ExpandedQuotePanel } from './today-expanded/ExpandedQuoteAndEveningPanels';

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
  visibleRecurringRules: RecurringTaskRule[];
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
  onAddRecurringTask: (payload: AddRecurringTaskPayload) => void;
  onToggleRecurringActive: (ruleId: string) => void;
  onDeleteRecurringRule: (ruleId: string) => void;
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
  visibleRecurringRules,
  autoQuotes,
  onUpdateData,
  onUpdatePersonLog,
  onToggleTask,
  onDeleteTask,
  onCyclePriority,
  onAddTask,
  onAddRecurringTask,
  onToggleRecurringActive,
  onDeleteRecurringRule,
  onMoveUndoneToTomorrow,
  onCompressImage,
}: TodayExpandedModalProps) {
  const scopeLabels = useScopeLabels();
  const [previewPhoto, setPreviewPhoto] = useState<MonthPhoto | null>(null);

  useMobileBackClose(Boolean(cardId), () => {
    if (previewPhoto) setPreviewPhoto(null);
    else onClose();
  });

  useEffect(() => {
    if (!cardId) return;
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

        <div className="flex-1 overflow-y-auto p-4 sm:p-7 space-y-5 sm:space-y-6 pb-safe">
          {cardId === 'vision' && (
            <ExpandedVisionPanel
              data={data}
              role={role}
              viewMode={viewMode}
              onChangeViewMode={onChangeViewMode}
              selectedDate={selectedDate}
              selectedMonth={selectedMonth}
              previewPhoto={previewPhoto}
              onSelectPreviewPhoto={setPreviewPhoto}
              onUpdateData={onUpdateData}
              onCompressImage={onCompressImage}
            />
          )}

          {cardId === 'timeFrames' && (
            <ExpandedTasksPanel
              viewMode={viewMode}
              selectedDate={selectedDate}
              visibleTasks={visibleTasks}
              visibleRecurringRules={visibleRecurringRules}
              onToggleTask={onToggleTask}
              onDeleteTask={onDeleteTask}
              onCyclePriority={onCyclePriority}
              onAddTask={onAddTask}
              onAddRecurringTask={onAddRecurringTask}
              onToggleRecurringActive={onToggleRecurringActive}
              onDeleteRecurringRule={onDeleteRecurringRule}
              onMoveUndoneToTomorrow={onMoveUndoneToTomorrow}
            />
          )}

          {cardId === 'progress' && (
            <ExpandedProgressPanel role={role} viewMode={viewMode} allTodayTasks={allTodayTasks} />
          )}

          {cardId === 'focuses' && (
            <ExpandedFocusesPanel role={role} log={log} onUpdatePersonLog={onUpdatePersonLog} />
          )}

          {cardId === 'habits' && (
            <ExpandedHabitsPanel
              data={data}
              role={role}
              viewMode={viewMode}
              onChangeViewMode={onChangeViewMode}
              log={log}
              onUpdateData={onUpdateData}
              onUpdatePersonLog={onUpdatePersonLog}
            />
          )}

          {cardId === 'quote' && (
            <ExpandedQuotePanel
              data={data}
              role={role}
              viewMode={viewMode}
              onChangeViewMode={onChangeViewMode}
              autoQuotes={autoQuotes}
              onUpdateData={onUpdateData}
            />
          )}

          {cardId === 'evening' && (
            <ExpandedEveningPanel
              log={log}
              selectedDate={selectedDate}
              undoneTasks={undoneTasks}
              onUpdatePersonLog={onUpdatePersonLog}
              onMoveUndoneToTomorrow={onMoveUndoneToTomorrow}
            />
          )}
        </div>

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
