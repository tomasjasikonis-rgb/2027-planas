import {
  AppData,
  DailyTask,
  RecurrenceFrequency,
  RecurringTaskRule,
} from '../types';
import {
  addDays,
  getDaysInMonth,
  getMondayWeekdayIndex,
  MAX_DATE_KEY,
  parseDateKey,
  WEEKDAYS_SHORT_LT,
} from './dates2027';
import { getDayRecord } from './rhythm';
import { createId } from './storage';

export const RECURRING_INSTANCE_PREFIX = 'rec-inst:';

export function isVirtualRecurringTaskId(id: string): boolean {
  return id.startsWith(RECURRING_INSTANCE_PREFIX);
}

export function buildVirtualRecurringTaskId(ruleId: string, dateKey: string): string {
  return `${RECURRING_INSTANCE_PREFIX}${ruleId}:${dateKey}`;
}

export function matchesRecurringRuleOnDate(rule: RecurringTaskRule, dateKey: string): boolean {
  if (!rule || !rule.active) return false;
  if (rule.startDate && dateKey < rule.startDate) return false;
  if (rule.skippedDates?.[dateKey]) return false;

  switch (rule.frequency) {
    case 'daily':
      return true;
    case 'weekdays': {
      const wd = getMondayWeekdayIndex(dateKey);
      return wd >= 0 && wd <= 4;
    }
    case 'weekly': {
      const wd = getMondayWeekdayIndex(dateKey);
      const allowed =
        Array.isArray(rule.daysOfWeek) && rule.daysOfWeek.length > 0
          ? rule.daysOfWeek
          : [getMondayWeekdayIndex(rule.startDate || dateKey)];
      return allowed.includes(wd);
    }
    case 'monthly': {
      const { year, month, day } = parseDateKey(dateKey);
      const fallbackDay = parseDateKey(rule.startDate || dateKey).day;
      const desired =
        typeof rule.dayOfMonth === 'number' && Number.isFinite(rule.dayOfMonth)
          ? Math.max(1, Math.min(31, Math.round(rule.dayOfMonth)))
          : fallbackDay;
      const clamped = Math.min(desired, getDaysInMonth(month, year));
      return day === clamped;
    }
    default:
      return false;
  }
}

export function getEffectiveTasksForDate(data: AppData, dateKey: string): DailyTask[] {
  const existing = data.days[dateKey]?.tasks ?? [];
  const rules = data.recurringTasks ?? [];
  if (rules.length === 0) return existing;

  const materializedRuleIds = new Set(
    existing.map((t) => t.sourceRecurringId).filter((id): id is string => Boolean(id))
  );

  const virtualTasks: DailyTask[] = [];
  for (const rule of rules) {
    if (materializedRuleIds.has(rule.id)) continue;
    if (!matchesRecurringRuleOnDate(rule, dateKey)) continue;
    virtualTasks.push({
      id: buildVirtualRecurringTaskId(rule.id, dateKey),
      text: rule.text,
      done: false,
      scope: rule.scope,
      owner: rule.owner,
      timeSlot: rule.timeSlot,
      reminderTime: rule.reminderTime,
      priority: rule.priority ?? 'normal',
      sourceRecurringId: rule.id,
    });
  }

  return virtualTasks.length > 0 ? [...existing, ...virtualTasks] : existing;
}

export function formatRecurrenceLabel(
  rule: Pick<RecurringTaskRule, 'frequency' | 'daysOfWeek' | 'dayOfMonth' | 'startDate'>
): string {
  switch (rule.frequency) {
    case 'daily':
      return 'Kasdien';
    case 'weekdays':
      return 'Darbo dienomis';
    case 'weekly': {
      const days =
        Array.isArray(rule.daysOfWeek) && rule.daysOfWeek.length > 0
          ? [...rule.daysOfWeek].sort((a, b) => a - b)
          : [getMondayWeekdayIndex(rule.startDate)];
      const labels = days.map((d) => WEEKDAYS_SHORT_LT[d]).join(', ');
      return `Kas savaitę · ${labels}`;
    }
    case 'monthly': {
      const day =
        typeof rule.dayOfMonth === 'number' && Number.isFinite(rule.dayOfMonth)
          ? Math.max(1, Math.min(31, Math.round(rule.dayOfMonth)))
          : parseDateKey(rule.startDate).day;
      return `Kas mėnesį · ${day} d.`;
    }
  }
}

export const RECURRENCE_FREQUENCY_LABELS: Record<RecurrenceFrequency, string> = {
  daily: 'Kasdien',
  weekdays: 'Darbo dienomis (Pr–Pn)',
  weekly: 'Kas savaitę',
  monthly: 'Kas mėnesį',
};

/**
 * Materializuoja virtualią pasikartojančią užduotį į pasirinktos dienos sąrašą su pritaikytu pakeitimu.
 */
export function upsertDayTaskFromEffective(
  data: AppData,
  dateKey: string,
  task: DailyTask,
  updater: (t: DailyTask) => DailyTask
): AppData {
  const rec = getDayRecord(data, dateKey);
  if (isVirtualRecurringTaskId(task.id)) {
    const materialized: DailyTask = updater({
      ...task,
      id: createId('tsk'),
    });
    return {
      ...data,
      days: {
        ...data.days,
        [dateKey]: {
          ...rec,
          tasks: [...rec.tasks, materialized],
        },
      },
    };
  }
  return {
    ...data,
    days: {
      ...data.days,
      [dateKey]: {
        ...rec,
        tasks: rec.tasks.map((t) => (t.id === task.id ? updater(t) : t)),
      },
    },
  };
}

/**
 * Perkelia neužbaigtas pasirinktos dienos užduotis į rytojų be dublikatų.
 * Virtualios pasikartojančios užduotys pažymimos kaip praleistos šiandien ir įrašomos rytoj kaip vienkartinės.
 */
export function moveUndoneTasksToTomorrow(
  data: AppData,
  fromDate: string,
  undoneTasks: DailyTask[]
): { nextData: AppData; movedCount: number } {
  if (undoneTasks.length === 0 || fromDate >= MAX_DATE_KEY) {
    return { nextData: data, movedCount: 0 };
  }

  const tomorrowKey = addDays(fromDate, 1);
  if (tomorrowKey === fromDate) {
    return { nextData: data, movedCount: 0 };
  }

  const recToday = getDayRecord(data, fromDate);
  const recTomorrow = getDayRecord(data, tomorrowKey);
  const effectiveTomorrow = getEffectiveTasksForDate(data, tomorrowKey);

  const existingTomorrowIds = new Set(effectiveTomorrow.map((t) => t.id));
  const existingTomorrowFingerprints = new Set(
    effectiveTomorrow.map((t) => `${t.text.trim().toLowerCase()}|${t.scope}|${t.owner}`)
  );

  const materializedIdsToRemove = new Set<string>();
  const recurringRuleIdsToSkip = new Set<string>();
  const tasksToAppendTomorrow: DailyTask[] = [];

  for (const task of undoneTasks) {
    if (isVirtualRecurringTaskId(task.id)) {
      if (task.sourceRecurringId) recurringRuleIdsToSkip.add(task.sourceRecurringId);
    } else {
      materializedIdsToRemove.add(task.id);
      if (task.sourceRecurringId) recurringRuleIdsToSkip.add(task.sourceRecurringId);
    }

    const fingerprint = `${task.text.trim().toLowerCase()}|${task.scope}|${task.owner}`;
    if (existingTomorrowIds.has(task.id) || existingTomorrowFingerprints.has(fingerprint)) {
      continue;
    }

    existingTomorrowFingerprints.add(fingerprint);
    const carried: DailyTask = {
      ...task,
      id: isVirtualRecurringTaskId(task.id) ? createId('tsk') : task.id,
      done: false,
      sourceRecurringId: undefined,
    };
    tasksToAppendTomorrow.push(carried);
  }

  const nextTodayTasks = recToday.tasks.filter((t) => !materializedIdsToRemove.has(t.id));
  const nextRecurringTasks =
    recurringRuleIdsToSkip.size > 0
      ? (data.recurringTasks ?? []).map((rule) =>
          recurringRuleIdsToSkip.has(rule.id)
            ? {
                ...rule,
                skippedDates: { ...(rule.skippedDates ?? {}), [fromDate]: true },
              }
            : rule
        )
      : data.recurringTasks;

  const nextData: AppData = {
    ...data,
    recurringTasks: nextRecurringTasks,
    days: {
      ...data.days,
      [fromDate]: { ...recToday, tasks: nextTodayTasks },
      [tomorrowKey]: {
        ...recTomorrow,
        tasks: [...recTomorrow.tasks, ...tasksToAppendTomorrow],
      },
    },
  };

  return {
    nextData,
    movedCount: undoneTasks.length,
  };
}
