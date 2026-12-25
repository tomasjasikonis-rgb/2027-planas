import React, { useState } from 'react';
import { ArrowRight, Bell, CalendarPlus, Check, Edit3, GripVertical, Minus, Plus, Repeat, Trash2 } from 'lucide-react';
import {
  DailyTask,
  RecurrenceFrequency,
  RecurringTaskRule,
  TaskPriority,
  TimeSlotId,
  ViewMode,
  VisibilityScope,
  WeeklyItem,
} from '../../types';
import { getMondayWeekdayIndex, parseDateKey, WEEKDAYS_SHORT_LT } from '../../lib/dates2027';
import { formatRecurrenceLabel } from '../../lib/recurringTasks';
import { TodayCardSize } from '../../lib/todayLayout';
import { ScopeSelector } from '../../components/ScopeBadge';
import { TIME_SLOTS } from './todayHelpers';
import { RecurringTasksPanel } from './RecurringTasksPanel';

export interface TaskEditDraft {
  text: string;
  reminderTime: string;
  priority: TaskPriority;
  timeSlot: TimeSlotId;
  scope: VisibilityScope;
}

export interface AddRecurringTaskPayload {
  text: string;
  timeSlot: TimeSlotId;
  reminderTime?: string;
  priority: TaskPriority;
  scope: VisibilityScope;
  frequency: RecurrenceFrequency;
  daysOfWeek?: (0 | 1 | 2 | 3 | 4 | 5 | 6)[];
  dayOfMonth?: number;
}

interface TodayTasksCardProps {
  wrapperProps: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };
  editToolbar: React.ReactNode;
  headerButton: React.ReactNode;
  collapsed: Record<string, boolean>;
  onToggleCollapse: (key: string) => void;
  cardSize: TodayCardSize;
  layoutEditMode: boolean;
  viewMode: ViewMode;
  selectedDate: string;
  scopeLabels: { as: string; bendras: string };
  visibleTasks: DailyTask[];
  undoneTasksCount: number;
  canMoveUndoneToTomorrow: boolean;
  onMoveUndoneToTomorrow: () => void;
  visibleRecurringRules: RecurringTaskRule[];
  onAddRecurringTask: (payload: AddRecurringTaskPayload) => void;
  onToggleRecurringActive: (ruleId: string) => void;
  onDeleteRecurringRule: (ruleId: string) => void;
  unlinkedWeekItems: WeeklyItem[];
  dragTaskId: string | null;
  dragOverSlot: TimeSlotId | null;
  onSetDragTaskId: (id: string | null) => void;
  onSetDragOverSlot: (slot: TimeSlotId | null) => void;
  onMoveTaskToSlot: (taskId: string, targetSlot: TimeSlotId) => void;
  editingTaskId: string | null;
  editDraft: TaskEditDraft | null;
  onStartEditTask: (task: DailyTask) => void;
  onChangeEditDraft: (draft: TaskEditDraft | null) => void;
  onCancelEditTask: () => void;
  onSaveEditTask: (e: React.FormEvent) => void;
  onToggleTask: (task: DailyTask) => void;
  onCyclePriority: (task: DailyTask) => void;
  onDeleteTask: (task: DailyTask) => void;
  addingSlot: TimeSlotId | null;
  slotTitle: string;
  slotReminder: string;
  slotPriority: TaskPriority;
  slotScope: VisibilityScope;
  onSetAddingSlot: (slot: TimeSlotId | null) => void;
  onChangeSlotTitle: (val: string) => void;
  onChangeSlotReminder: (val: string) => void;
  onChangeSlotPriority: (p: TaskPriority) => void;
  onChangeSlotScope: (s: VisibilityScope) => void;
  onAddTask: (payload: {
    text: string;
    timeSlot: TimeSlotId;
    reminderTime?: string;
    priority: TaskPriority;
    scope: VisibilityScope;
  }) => void;
  onImportWeekItemToDay: (weekItemId: string) => void;
}

export function TodayTasksCard({
  wrapperProps,
  editToolbar,
  headerButton,
  collapsed,
  onToggleCollapse,
  cardSize,
  layoutEditMode,
  viewMode,
  selectedDate,
  scopeLabels,
  visibleTasks,
  undoneTasksCount,
  canMoveUndoneToTomorrow,
  onMoveUndoneToTomorrow,
  visibleRecurringRules,
  onAddRecurringTask,
  onToggleRecurringActive,
  onDeleteRecurringRule,
  unlinkedWeekItems,
  dragTaskId,
  dragOverSlot,
  onSetDragTaskId,
  onSetDragOverSlot,
  onMoveTaskToSlot,
  editingTaskId,
  editDraft,
  onStartEditTask,
  onChangeEditDraft,
  onCancelEditTask,
  onSaveEditTask,
  onToggleTask,
  onCyclePriority,
  onDeleteTask,
  addingSlot,
  slotTitle,
  slotReminder,
  slotPriority,
  slotScope,
  onSetAddingSlot,
  onChangeSlotTitle,
  onChangeSlotReminder,
  onChangeSlotPriority,
  onChangeSlotScope,
  onAddTask,
  onImportWeekItemToDay,
}: TodayTasksCardProps) {
  const isCompactPlan = cardSize === 'S';
  const defaultWeekday = getMondayWeekdayIndex(selectedDate);
  const defaultDayOfMonth = parseDateKey(selectedDate).day;
  const [slotRepeat, setSlotRepeat] = useState<'none' | RecurrenceFrequency>('none');
  const [slotWeekdays, setSlotWeekdays] = useState<(0 | 1 | 2 | 3 | 4 | 5 | 6)[]>([defaultWeekday]);
  const [slotMonthDay, setSlotMonthDay] = useState<number>(defaultDayOfMonth);

  const recurringRuleMap = new Map(visibleRecurringRules.map((r) => [r.id, r]));

  const resetRepeatDraft = () => {
    setSlotRepeat('none');
    setSlotWeekdays([getMondayWeekdayIndex(selectedDate)]);
    setSlotMonthDay(parseDateKey(selectedDate).day);
  };

  return (
    <section {...wrapperProps}>
      {editToolbar}
      <div className="flex items-center justify-between gap-2">
        {headerButton}
        <div className="flex items-center gap-1.5 shrink-0">
          {undoneTasksCount > 0 && canMoveUndoneToTomorrow && (
            <button
              type="button"
              onClick={onMoveUndoneToTomorrow}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: 'var(--surface-soft)',
                borderColor: 'var(--border)',
                color: 'var(--accent)',
              }}
              title={`Perkelti neužbaigtas užduotis (${undoneTasksCount}) į rytojų`}
            >
              <span className="hidden sm:inline">Neužbaigtas į rytojų</span>
              <span className="sm:hidden">Į rytojų</span>
              <span className="tabular-nums">({undoneTasksCount})</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleCollapse('timeFrames')}
            className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
            title={collapsed.timeFrames ? 'Išskleisti kortelę' : 'Sutraukti kortelę'}
          >
            {collapsed.timeFrames ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed.timeFrames && (
        <>
          <div className={isCompactPlan ? 'space-y-2' : 'space-y-3'}>
            {TIME_SLOTS.map((slot) => {
              const SlotIcon = slot.icon;
              const slotCollapsed = Boolean(collapsed[`slot-${slot.id}`]);
              const slotTasks = visibleTasks.filter((t) => (t.timeSlot ?? 'diena') === slot.id);
              const isDropTarget = dragTaskId !== null && dragOverSlot === slot.id;

              return (
                <div
                  key={slot.id}
                  onDragOver={(e) => {
                    if (!dragTaskId) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverSlot !== slot.id) onSetDragOverSlot(slot.id);
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null) && dragOverSlot === slot.id) {
                      onSetDragOverSlot(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId = e.dataTransfer.getData('text/plain') || dragTaskId;
                    if (droppedId) onMoveTaskToSlot(droppedId, slot.id);
                    onSetDragTaskId(null);
                    onSetDragOverSlot(null);
                  }}
                  className={`rounded-2xl border overflow-hidden transition-all ${
                    isCompactPlan ? 'p-2.5 space-y-1.5' : 'p-3.5 space-y-2.5'
                  } ${isDropTarget ? 'border-dashed ring-2 ring-[var(--accent-soft)]' : ''}`}
                  style={{
                    background: slot.bgDark,
                    borderColor: isDropTarget ? 'var(--accent)' : 'var(--border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <SlotIcon
                        className="w-4 h-4 shrink-0"
                        style={{ color: slot.id === 'vakaras' ? 'var(--shared)' : 'var(--accent)' }}
                      />
                      <span className="text-[13px] font-extrabold tracking-[0.09em] truncate" style={{ color: 'var(--text)' }}>
                        {slot.label}{' '}
                        <span className="font-semibold text-xs" style={{ color: 'var(--text-muted)' }}>
                          ({slot.range})
                        </span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleCollapse(`slot-${slot.id}`)}
                      className="w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                      title={slotCollapsed ? 'Išskleisti rėmą' : 'Sutraukti rėmą'}
                    >
                      {slotCollapsed ? <Plus className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                    </button>
                  </div>

                  {!slotCollapsed && (
                    <div className="space-y-1.5">
                      {slotTasks.map((task) => {
                        const isShared = task.scope === 'bendras';
                        const isEditing = editingTaskId === task.id && editDraft;

                        if (isEditing) {
                          return (
                            <form
                              key={task.id}
                              onSubmit={onSaveEditTask}
                              className="p-3 rounded-xl border space-y-2.5 animate-fade-in"
                              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--accent)' }}
                            >
                              <input
                                type="text"
                                value={editDraft.text}
                                onChange={(e) => onChangeEditDraft({ ...editDraft, text: e.target.value })}
                                className="input-field !py-1.5 text-xs"
                                autoFocus
                              />
                              <div className="grid grid-cols-2 gap-2">
                                <label className="text-[10px] space-y-1" style={{ color: 'var(--text-muted)' }}>
                                  Priminimo laikas 🔔
                                  <input
                                    type="time"
                                    value={editDraft.reminderTime}
                                    onChange={(e) => onChangeEditDraft({ ...editDraft, reminderTime: e.target.value })}
                                    className="input-field !py-1 !px-2 text-xs"
                                  />
                                </label>
                                <label className="text-[10px] space-y-1" style={{ color: 'var(--text-muted)' }}>
                                  Laiko langas
                                  <select
                                    value={editDraft.timeSlot}
                                    onChange={(e) =>
                                      onChangeEditDraft({ ...editDraft, timeSlot: e.target.value as TimeSlotId })
                                    }
                                    className="input-field !py-1 !px-2 text-xs"
                                  >
                                    <option value="rytas">Rytas</option>
                                    <option value="diena">Diena</option>
                                    <option value="vakaras">Vakaras</option>
                                  </select>
                                </label>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="inline-flex items-center gap-1">
                                  {(
                                    [
                                      { id: 'normal', label: 'Įprasta' },
                                      { id: 'butina', label: 'Būtina' },
                                      { id: 'skubu', label: 'Labai skubu' },
                                    ] as { id: TaskPriority; label: string }[]
                                  ).map((p) => (
                                    <button
                                      key={p.id}
                                      type="button"
                                      onClick={() => onChangeEditDraft({ ...editDraft, priority: p.id })}
                                      className="px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer"
                                      style={{
                                        backgroundColor:
                                          editDraft.priority === p.id
                                            ? p.id === 'skubu'
                                              ? 'var(--danger-soft)'
                                              : p.id === 'butina'
                                                ? 'var(--accent-soft)'
                                                : 'var(--surface-hover)'
                                            : 'transparent',
                                        borderColor:
                                          editDraft.priority === p.id
                                            ? p.id === 'skubu'
                                              ? 'var(--danger)'
                                              : p.id === 'butina'
                                                ? 'var(--accent)'
                                                : 'var(--border-strong)'
                                            : 'var(--border)',
                                        color:
                                          editDraft.priority === p.id
                                            ? p.id === 'skubu'
                                              ? 'var(--danger)'
                                              : p.id === 'butina'
                                                ? 'var(--accent)'
                                                : 'var(--text)'
                                            : 'var(--text-muted)',
                                      }}
                                    >
                                      {p.label}
                                    </button>
                                  ))}
                                </div>
                                <ScopeSelector
                                  value={editDraft.scope}
                                  onChange={(s) => onChangeEditDraft({ ...editDraft, scope: s })}
                                  compact
                                />
                              </div>
                              <div className="flex items-center justify-between pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteTask(task);
                                    onCancelEditTask();
                                  }}
                                  className="inline-flex items-center gap-1 text-xs cursor-pointer"
                                  style={{ color: 'var(--danger)' }}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Ištrinti
                                </button>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={onCancelEditTask}
                                    className="btn-ghost !py-1 !px-2.5 text-xs"
                                  >
                                    Atšaukti
                                  </button>
                                  <button type="submit" className="btn-primary !py-1 !px-3 text-xs">
                                    Išsaugoti
                                  </button>
                                </div>
                              </div>
                            </form>
                          );
                        }

                        return (
                          <div
                            key={task.id}
                            draggable={!layoutEditMode}
                            onDragStart={(e) => {
                              if (layoutEditMode) return;
                              e.stopPropagation();
                              onSetDragTaskId(task.id);
                              e.dataTransfer.setData('text/plain', task.id);
                              e.dataTransfer.effectAllowed = 'move';
                            }}
                            onDragEnd={() => {
                              onSetDragTaskId(null);
                              onSetDragOverSlot(null);
                            }}
                            className={`group flex flex-wrap sm:flex-nowrap items-start gap-x-2 gap-y-1.5 py-2.5 sm:py-1.5 px-2.5 sm:px-2 rounded-xl transition-all hover:bg-[var(--surface-hover)] active:bg-[var(--surface-hover)] min-w-0 ${
                              dragTaskId === task.id ? 'opacity-45 scale-[0.99]' : ''
                            }`}
                          >
                            <span
                              className="mt-1 opacity-25 group-hover:opacity-75 cursor-grab active:cursor-grabbing shrink-0 hidden sm:inline-flex"
                              style={{ color: 'var(--text-subtle)' }}
                              title="Nutempti į kitą paros laiką (Rytas / Diena / Vakaras)"
                            >
                              <GripVertical className="w-3 h-3" />
                            </span>

                            <button
                              type="button"
                              onClick={() => onToggleTask(task)}
                              className="mt-0.5 px-1.5 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide shrink-0 cursor-pointer"
                              style={{
                                backgroundColor: isShared ? 'var(--shared-soft)' : 'var(--accent-soft)',
                                borderColor: isShared
                                  ? 'color-mix(in srgb, var(--shared) 45%, transparent)'
                                  : 'color-mix(in srgb, var(--accent) 45%, transparent)',
                                color: isShared ? 'var(--shared)' : 'var(--accent)',
                              }}
                              title="Spustelėkite pažymėti kaip atliktą"
                            >
                              {isShared ? scopeLabels.bendras : scopeLabels.as}
                            </button>

                            <button
                              type="button"
                              onClick={() => onToggleTask(task)}
                              className={`flex-1 min-w-[110px] sm:min-w-0 text-left leading-snug cursor-pointer break-words ${
                                isCompactPlan ? 'text-xs line-clamp-1' : 'text-sm sm:text-[13px] line-clamp-2'
                              } ${task.done ? 'line-through opacity-55' : 'font-medium'}`}
                              title={task.text}
                            >
                              {task.text}
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0 ml-auto mt-0.5">
                              {task.sourceRecurringId && (
                                <span
                                  className="inline-flex items-center"
                                  style={{ color: 'var(--accent)', opacity: 0.85 }}
                                  title={
                                    recurringRuleMap.get(task.sourceRecurringId)
                                      ? `Pasikartojanti · ${formatRecurrenceLabel(recurringRuleMap.get(task.sourceRecurringId)!)}`
                                      : 'Pasikartojanti užduotis'
                                  }
                                >
                                  <Repeat className="w-3 h-3" />
                                </span>
                              )}

                              {task.reminderTime && (
                                <button
                                  type="button"
                                  onClick={() => onStartEditTask(task)}
                                  className="inline-flex items-center gap-1 text-[11px] sm:text-[10.5px] tabular-nums cursor-pointer opacity-85 hover:opacity-100"
                                  style={{ color: 'var(--text-muted)' }}
                                  title={`Priminimas ${task.reminderTime} · Keisti`}
                                >
                                  <Bell className="w-3 h-3" />
                                  <span>{task.reminderTime}</span>
                                </button>
                              )}

                              {task.done ? (
                                <button
                                  type="button"
                                  onClick={() => onToggleTask(task)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer px-1.5 py-0.5 rounded-md hover:bg-[var(--rest-soft)]"
                                  style={{ color: 'var(--rest)' }}
                                  title="Spustelėkite atžymėti"
                                >
                                  Atlikta
                                  <Check className="w-3 h-3" />
                                </button>
                              ) : task.priority === 'skubu' ? (
                                <button
                                  type="button"
                                  onClick={() => onCyclePriority(task)}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold uppercase tracking-wide cursor-pointer"
                                  style={{
                                    backgroundColor: 'var(--danger-soft)',
                                    borderColor: 'color-mix(in srgb, var(--danger) 55%, transparent)',
                                    color: 'var(--danger)',
                                  }}
                                  title="Spustelėkite pakeisti svarbumą"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                  Labai skubu
                                </button>
                              ) : task.priority === 'butina' ? (
                                <button
                                  type="button"
                                  onClick={() => onCyclePriority(task)}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold uppercase tracking-wide cursor-pointer"
                                  style={{
                                    backgroundColor: 'var(--accent-soft)',
                                    borderColor: 'color-mix(in srgb, var(--accent) 48%, transparent)',
                                    color: 'var(--accent)',
                                  }}
                                  title="Spustelėkite pakeisti į Labai skubu arba Įprasta"
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                  Būtina
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onCyclePriority(task)}
                                  className="opacity-0 group-hover:opacity-75 hover:!opacity-100 px-1.5 py-0.5 rounded-md border text-[10px] font-medium cursor-pointer transition-opacity"
                                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                                  title="Pažymėti kaip Būtina"
                                >
                                  Būtina
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => onStartEditTask(task)}
                                className="opacity-75 sm:opacity-60 group-hover:opacity-100 p-2 sm:p-1 rounded-lg cursor-pointer transition-opacity hover:bg-[var(--surface)]"
                                style={{ color: 'var(--text-muted)' }}
                                aria-label="Redaguoti užduotį"
                                title="Redaguoti / priminimas"
                              >
                                <Edit3 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {addingSlot === slot.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!slotTitle.trim()) return;
                            if (slotRepeat === 'none') {
                              onAddTask({
                                text: slotTitle,
                                timeSlot: slot.id,
                                reminderTime: slotReminder,
                                priority: slotPriority,
                                scope: slotScope,
                              });
                            } else {
                              onAddRecurringTask({
                                text: slotTitle,
                                timeSlot: slot.id,
                                reminderTime: slotReminder || undefined,
                                priority: slotPriority,
                                scope: slotScope,
                                frequency: slotRepeat,
                                daysOfWeek:
                                  slotRepeat === 'weekly'
                                    ? slotWeekdays.length > 0
                                      ? slotWeekdays
                                      : [defaultWeekday]
                                    : undefined,
                                dayOfMonth:
                                  slotRepeat === 'monthly'
                                    ? Math.max(1, Math.min(31, slotMonthDay || defaultDayOfMonth))
                                    : undefined,
                              });
                            }
                            onChangeSlotTitle('');
                            onChangeSlotReminder('');
                            onChangeSlotPriority('normal');
                            resetRepeatDraft();
                            onSetAddingSlot(null);
                          }}
                          className="p-3 rounded-xl border space-y-2.5 mt-1 animate-fade-in"
                          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}
                        >
                          <input
                            type="text"
                            value={slotTitle}
                            onChange={(e) => onChangeSlotTitle(e.target.value)}
                            placeholder={slot.addPlaceholder}
                            className="input-field !py-1.5 text-xs"
                            autoFocus
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1">
                              {(
                                [
                                  { id: 'normal', label: 'Įprasta' },
                                  { id: 'butina', label: 'Būtina' },
                                  { id: 'skubu', label: 'Labai skubu' },
                                ] as { id: TaskPriority; label: string }[]
                              ).map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => onChangeSlotPriority(p.id)}
                                  className="px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer"
                                  style={{
                                    backgroundColor:
                                      slotPriority === p.id
                                        ? p.id === 'skubu'
                                          ? 'var(--danger-soft)'
                                          : p.id === 'butina'
                                            ? 'var(--accent-soft)'
                                            : 'var(--surface-hover)'
                                        : 'transparent',
                                    borderColor:
                                      slotPriority === p.id
                                        ? p.id === 'skubu'
                                          ? 'var(--danger)'
                                          : p.id === 'butina'
                                            ? 'var(--accent)'
                                            : 'var(--border-strong)'
                                        : 'var(--border)',
                                    color:
                                      slotPriority === p.id
                                        ? p.id === 'skubu'
                                          ? 'var(--danger)'
                                          : p.id === 'butina'
                                            ? 'var(--accent)'
                                            : 'var(--text)'
                                        : 'var(--text-muted)',
                                  }}
                                >
                                  {p.label}
                                </button>
                              ))}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <label
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px]"
                                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                                title="Kartojimas"
                              >
                                <Repeat className="w-3 h-3 shrink-0" style={{ color: slotRepeat === 'none' ? 'var(--text-subtle)' : 'var(--accent)' }} />
                                <select
                                  value={slotRepeat}
                                  onChange={(e) => setSlotRepeat(e.target.value as 'none' | RecurrenceFrequency)}
                                  className="bg-transparent outline-none text-[11px] cursor-pointer"
                                  style={{ color: 'var(--text)' }}
                                >
                                  <option value="none">Vienkartinė</option>
                                  <option value="daily">Kasdien</option>
                                  <option value="weekdays">Pr–Pn</option>
                                  <option value="weekly">Kas savaitę</option>
                                  <option value="monthly">Kas mėnesį</option>
                                </select>
                              </label>

                              <label
                                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px]"
                                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                                title="Priminimo laikrodis"
                              >
                                <Bell className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                                <input
                                  type="time"
                                  value={slotReminder}
                                  onChange={(e) => onChangeSlotReminder(e.target.value)}
                                  className="bg-transparent outline-none text-xs w-[74px]"
                                  style={{ color: 'var(--text)' }}
                                />
                              </label>
                            </div>
                          </div>

                          {slotRepeat === 'weekly' && (
                            <div className="flex flex-wrap items-center gap-1">
                              {WEEKDAYS_SHORT_LT.map((dayLabel, idx) => {
                                const wd = idx as 0 | 1 | 2 | 3 | 4 | 5 | 6;
                                const active = slotWeekdays.includes(wd);
                                return (
                                  <button
                                    key={dayLabel}
                                    type="button"
                                    onClick={() =>
                                      setSlotWeekdays((prev) =>
                                        prev.includes(wd)
                                          ? prev.length > 1
                                            ? prev.filter((d) => d !== wd)
                                            : prev
                                          : [...prev, wd].sort((a, b) => a - b)
                                      )
                                    }
                                    className="px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer"
                                    style={{
                                      backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                                      color: active ? 'var(--accent)' : 'var(--text-muted)',
                                    }}
                                  >
                                    {dayLabel}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {slotRepeat === 'monthly' && (
                            <label className="inline-flex items-center gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              Mėnesio diena:
                              <input
                                type="number"
                                min={1}
                                max={31}
                                value={slotMonthDay}
                                onChange={(e) => setSlotMonthDay(Math.max(1, Math.min(31, Number(e.target.value) || 1)))}
                                className="input-field !py-1 !px-2 !w-16 text-xs text-center tabular-nums"
                              />
                              <span>d.</span>
                            </label>
                          )}

                          <div className="flex items-center justify-between gap-2">
                            <ScopeSelector value={slotScope} onChange={onChangeSlotScope} compact />
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  resetRepeatDraft();
                                  onSetAddingSlot(null);
                                }}
                                className="btn-ghost !py-1 !px-2 text-xs"
                              >
                                Atšaukti
                              </button>
                              <button type="submit" disabled={!slotTitle.trim()} className="btn-primary !py-1 !px-3 text-xs">
                                {slotRepeat === 'none' ? 'Pridėti' : 'Išsaugoti kartojimą'}
                              </button>
                            </div>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            resetRepeatDraft();
                            onSetAddingSlot(slot.id);
                            onChangeSlotReminder('');
                            onChangeSlotPriority('normal');
                            onChangeSlotScope(viewMode === 'musu' ? 'bendras' : 'as');
                          }}
                          className="w-full text-left px-2.5 py-2.5 sm:px-2 sm:py-1 rounded-xl text-sm sm:text-xs font-medium sm:font-normal cursor-pointer transition-colors hover:text-[var(--text)] active:bg-[var(--surface-hover)]"
                          style={{ color: 'var(--text-subtle)' }}
                        >
                          + {slot.addPlaceholder}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <RecurringTasksPanel
            rules={visibleRecurringRules}
            scopeLabels={scopeLabels}
            onToggleActive={onToggleRecurringActive}
            onDeleteRule={onDeleteRecurringRule}
          />

          {unlinkedWeekItems.length > 0 && (
            <div
              className="p-3 rounded-2xl border space-y-2"
              style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  <CalendarPlus className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                  Iš savaitės plano ({unlinkedWeekItems.length})
                </span>
                {unlinkedWeekItems.length > 1 && (
                  <button
                    type="button"
                    onClick={() => unlinkedWeekItems.forEach((item) => onImportWeekItemToDay(item.id))}
                    className="text-[11px] font-semibold cursor-pointer hover:underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    Įtraukti visus
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {unlinkedWeekItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onImportWeekItemToDay(item.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs cursor-pointer transition-colors hover:bg-[var(--surface-hover)] max-w-full"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: item.scope === 'bendras' ? 'color-mix(in srgb, var(--shared) 45%, var(--border))' : 'var(--border)',
                      color: 'var(--text)',
                    }}
                    title="Įtraukti į šios dienos planą"
                  >
                    <Plus className="w-3 h-3 shrink-0" style={{ color: item.scope === 'bendras' ? 'var(--shared)' : 'var(--accent)' }} />
                    <span className="truncate">{item.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
