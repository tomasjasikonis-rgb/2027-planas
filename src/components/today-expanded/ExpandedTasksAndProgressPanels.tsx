import { useEffect, useState } from 'react';
import { Bell, Check, Moon, Plus, Sun, Sunrise, Trash2 } from 'lucide-react';
import { DailyTask, PersonRole, TaskPriority, TimeSlotId, ViewMode, VisibilityScope } from '../../types';
import { ScopeBadge, ScopeSelector, useScopeLabels } from '../ScopeBadge';

interface ExpandedTasksPanelProps {
  viewMode: ViewMode;
  visibleTasks: DailyTask[];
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
}

export function ExpandedTasksPanel({
  viewMode,
  visibleTasks,
  onToggleTask,
  onDeleteTask,
  onCyclePriority,
  onAddTask,
}: ExpandedTasksPanelProps) {
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskSlot, setNewTaskSlot] = useState<TimeSlotId>('rytas');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('normal');
  const [newTaskReminder, setNewTaskReminder] = useState('');
  const [newTaskScope, setNewTaskScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  useEffect(() => {
    setNewTaskScope(viewMode === 'musu' ? 'bendras' : 'as');
  }, [viewMode]);

  return (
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
