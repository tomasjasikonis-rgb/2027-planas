import { useEffect, useState } from 'react';
import { ArrowRight, Bell, Check, Moon, Plus, Repeat, Sun, Sunrise, Trash2 } from 'lucide-react';
import {
  DailyTask,
  PersonRole,
  RecurrenceFrequency,
  RecurringTaskRule,
  TaskPriority,
  TimeSlotId,
  ViewMode,
  VisibilityScope,
} from '../../types';
import { getMondayWeekdayIndex, MAX_DATE_KEY, parseDateKey, WEEKDAYS_SHORT_LT } from '../../lib/dates2027';
import { ScopeBadge, ScopeSelector, useScopeLabels } from '../ScopeBadge';
import type { AddRecurringTaskPayload } from '../../sections/today/TodayTasksCard';
import { RecurringTasksPanel } from '../../sections/today/RecurringTasksPanel';

interface ExpandedTasksPanelProps {
  viewMode: ViewMode;
  selectedDate: string;
  visibleTasks: DailyTask[];
  visibleRecurringRules: RecurringTaskRule[];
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
}

export function ExpandedTasksPanel({
  viewMode,
  selectedDate,
  visibleTasks,
  visibleRecurringRules,
  onToggleTask,
  onDeleteTask,
  onCyclePriority,
  onAddTask,
  onAddRecurringTask,
  onToggleRecurringActive,
  onDeleteRecurringRule,
  onMoveUndoneToTomorrow,
}: ExpandedTasksPanelProps) {
  const scopeLabels = useScopeLabels();
  const defaultWeekday = getMondayWeekdayIndex(selectedDate);
  const defaultDayOfMonth = parseDateKey(selectedDate).day;

  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskSlot, setNewTaskSlot] = useState<TimeSlotId>('rytas');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('normal');
  const [newTaskReminder, setNewTaskReminder] = useState('');
  const [newTaskScope, setNewTaskScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');
  const [repeat, setRepeat] = useState<'none' | RecurrenceFrequency>('none');
  const [weekdays, setWeekdays] = useState<(0 | 1 | 2 | 3 | 4 | 5 | 6)[]>([defaultWeekday]);
  const [monthDay, setMonthDay] = useState<number>(defaultDayOfMonth);

  useEffect(() => {
    setNewTaskScope(viewMode === 'musu' ? 'bendras' : 'as');
  }, [viewMode]);

  const undoneCount = visibleTasks.filter((t) => !t.done).length;

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newTaskText.trim()) return;
          if (repeat === 'none') {
            onAddTask({
              text: newTaskText,
              timeSlot: newTaskSlot,
              priority: newTaskPriority,
              reminderTime: newTaskReminder || undefined,
              scope: newTaskScope,
            });
          } else {
            onAddRecurringTask({
              text: newTaskText,
              timeSlot: newTaskSlot,
              priority: newTaskPriority,
              reminderTime: newTaskReminder || undefined,
              scope: newTaskScope,
              frequency: repeat,
              daysOfWeek: repeat === 'weekly' ? (weekdays.length > 0 ? weekdays : [defaultWeekday]) : undefined,
              dayOfMonth: repeat === 'monthly' ? Math.max(1, Math.min(31, monthDay || defaultDayOfMonth)) : undefined,
            });
          }
          setNewTaskText('');
          setNewTaskReminder('');
          setNewTaskPriority('normal');
          setRepeat('none');
          setWeekdays([getMondayWeekdayIndex(selectedDate)]);
          setMonthDay(parseDateKey(selectedDate).day);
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
            className="input-field md:col-span-4"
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
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as 'none' | RecurrenceFrequency)}
            className="input-field md:col-span-2 text-xs"
            title="Kartojimo taisyklė"
          >
            <option value="none">Vienkartinė</option>
            <option value="daily">Kasdien</option>
            <option value="weekdays">Darbo dienomis</option>
            <option value="weekly">Kas savaitę</option>
            <option value="monthly">Kas mėnesį</option>
          </select>
          <label className="md:col-span-2 flex items-center gap-1.5 input-field !py-1.5 text-xs">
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

        {repeat === 'weekly' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {WEEKDAYS_SHORT_LT.map((dayLabel, idx) => {
              const wd = idx as 0 | 1 | 2 | 3 | 4 | 5 | 6;
              const active = weekdays.includes(wd);
              return (
                <button
                  key={dayLabel}
                  type="button"
                  onClick={() =>
                    setWeekdays((prev) =>
                      prev.includes(wd)
                        ? prev.length > 1
                          ? prev.filter((d) => d !== wd)
                          : prev
                        : [...prev, wd].sort((a, b) => a - b)
                    )
                  }
                  className="px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer"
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

        {repeat === 'monthly' && (
          <label className="inline-flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            Mėnesio diena:
            <input
              type="number"
              min={1}
              max={31}
              value={monthDay}
              onChange={(e) => setMonthDay(Math.max(1, Math.min(31, Number(e.target.value) || 1)))}
              className="input-field !py-1 !px-2 !w-16 text-xs text-center tabular-nums"
            />
            <span>d.</span>
          </label>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <ScopeSelector value={newTaskScope} onChange={setNewTaskScope} compact />
          <div className="flex flex-wrap items-center gap-2">
            {undoneCount > 0 && selectedDate < MAX_DATE_KEY && (
              <button
                type="button"
                onClick={onMoveUndoneToTomorrow}
                className="btn-ghost text-xs"
              >
                Neužbaigtas į rytojų ({undoneCount})
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button type="submit" disabled={!newTaskText.trim()} className="btn-primary text-xs">
              <Plus className="w-4 h-4" />
              {repeat === 'none' ? 'Pridėti užduotį' : 'Išsaugoti pasikartojančią'}
            </button>
          </div>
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
                          {task.sourceRecurringId && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[10.5px]"
                              style={{ color: 'var(--accent)' }}
                              title="Pasikartojanti užduotis"
                            >
                              <Repeat className="w-3 h-3" />
                            </span>
                          )}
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

      <RecurringTasksPanel
        rules={visibleRecurringRules}
        scopeLabels={scopeLabels}
        onToggleActive={onToggleRecurringActive}
        onDeleteRule={onDeleteRecurringRule}
        defaultOpen
      />
    </div>
  );
}

interface ExpandedProgressPanelProps {
  role: PersonRole;
  viewMode: ViewMode;
  allTodayTasks: DailyTask[];
}

export function ExpandedProgressPanel({ role, viewMode, allTodayTasks }: ExpandedProgressPanelProps) {
  const scopeLabels = useScopeLabels();
  const myTasks = allTodayTasks.filter((t) => t.scope === 'as' && t.owner === role);
  const myDone = myTasks.filter((t) => t.done).length;
  const myPct = myTasks.length === 0 ? 0 : Math.round((myDone / myTasks.length) * 100);

  const sharedOnlyTasks = allTodayTasks.filter((t) => t.scope === 'bendras');
  const sharedDone = sharedOnlyTasks.filter((t) => t.done).length;
  const sharedPct = sharedOnlyTasks.length === 0 ? 0 : Math.round((sharedDone / sharedOnlyTasks.length) * 100);
  const activeProgressTasks = viewMode === 'musu' ? sharedOnlyTasks : myTasks;

  return (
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
  );
}
