import { AppData, DayRecord, PersonDayLog, PersonRole, TrackerSettings } from '../types';
import { addDays, getMondayWeekdayIndex, WEEKDAYS_FULL_LT } from './dates2027';

export function createEmptyPersonDayLog(): PersonDayLog {
  return {
    isRestDay: false,
    mood: null,
    energy: null,
    note: '',
    focuses: [],
    trackers: {
      waterGlasses: 0,
      sleepHours: null,
      sleepQuality: null,
      supplementsTaken: {},
    },
  };
}

export function createEmptyDayRecord(date: string): DayRecord {
  return {
    date,
    byPerson: {
      as: createEmptyPersonDayLog(),
      partneris: createEmptyPersonDayLog(),
    },
    tasks: [],
  };
}

export function getDayRecord(data: AppData, date: string): DayRecord {
  return data.days[date] ?? createEmptyDayRecord(date);
}

export function isDayActiveForPerson(
  record: DayRecord | undefined,
  role: PersonRole,
  settings?: TrackerSettings
): boolean {
  if (!record) return false;
  const log = record.byPerson[role];
  if (!log || log.isRestDay) return false;

  const hasFocusDone = log.focuses.some((f) => f.done);
  const hasTaskDone = record.tasks.some(
    (t) => t.done && (t.scope === 'bendras' || t.owner === role)
  );
  const hasCheckin = log.mood !== null || log.energy !== null || log.note.trim().length > 0;
  const hasTracker =
    (settings?.water !== false && log.trackers.waterGlasses >= 3) ||
    (settings?.sleep !== false && log.trackers.sleepHours !== null && log.trackers.sleepHours > 0) ||
    (settings?.supplements !== false &&
      Object.values(log.trackers.supplementsTaken || {}).some(Boolean));

  return hasFocusDone || hasTaskDone || hasCheckin || hasTracker;
}

export interface RhythmMetrics {
  windowDays: number;
  activeDays: number;
  restDays: number;
  quietDays: number;
  percentage: number;
  isAllRest: boolean;
}

export function calculateRhythmWindow(
  data: AppData,
  endDateKey: string,
  windowDays: number,
  role: PersonRole
): RhythmMetrics {
  let activeDays = 0;
  let restDays = 0;
  let quietDays = 0;
  let evaluatedDays = 0;
  const settings = data.trackerSettings[role];

  for (let i = 0; i < windowDays; i++) {
    const dk = addDays(endDateKey, -i);
    if (i > 0 && dk === addDays(endDateKey, -(i - 1))) break;
    evaluatedDays++;
    const rec = data.days[dk];
    const log = rec?.byPerson[role];
    if (log?.isRestDay) restDays++;
    else if (isDayActiveForPerson(rec, role, settings)) activeDays++;
    else quietDays++;
  }

  const expectedActiveDays = evaluatedDays - restDays;
  const isAllRest = evaluatedDays > 0 && expectedActiveDays === 0;
  const percentage = isAllRest
    ? 100
    : expectedActiveDays > 0
      ? Math.round((activeDays / expectedActiveDays) * 100)
      : 0;

  return { windowDays: evaluatedDays, activeDays, restDays, quietDays, percentage, isAllRest };
}

export interface MoodEnergyPoint {
  date: string;
  mood: number | null;
  energy: number | null;
  isRestDay: boolean;
  sleepHours: number | null;
}

export interface MoodEnergyInsights {
  series: MoodEnergyPoint[];
  avgMood: number | null;
  avgEnergy: number | null;
  loggedCount: number;
  restDaysCount: number;
  bestWeekday: string | null;
  postRestEnergyBoost: number | null;
  goodSleepEnergyAvg: number | null;
  shortSleepEnergyAvg: number | null;
}

export function computeMoodEnergyInsights(
  data: AppData,
  referenceDate: string,
  role: PersonRole,
  daysBack = 30
): MoodEnergyInsights {
  const series: MoodEnergyPoint[] = [];
  const allDates = Object.keys(data.days)
    .filter((d) => d <= referenceDate)
    .sort();

  const windowDates: string[] = [];
  for (let i = daysBack - 1; i >= 0; i--) {
    const dk = addDays(referenceDate, -i);
    if (!windowDates.includes(dk)) windowDates.push(dk);
  }

  for (const dk of windowDates) {
    const log = data.days[dk]?.byPerson[role];
    series.push({
      date: dk,
      mood: log?.mood ?? null,
      energy: log?.energy ?? null,
      isRestDay: log?.isRestDay ?? false,
      sleepHours: log?.trackers.sleepHours ?? null,
    });
  }

  let moodSum = 0;
  let moodCount = 0;
  let energySum = 0;
  let energyCount = 0;
  let restDaysCount = 0;
  const weekdayEnergy: Record<number, { sum: number; count: number }> = {};
  let postRestSum = 0;
  let postRestCount = 0;
  let normalEnergySum = 0;
  let normalEnergyCount = 0;
  let goodSleepSum = 0;
  let goodSleepCount = 0;
  let shortSleepSum = 0;
  let shortSleepCount = 0;

  for (const dk of allDates) {
    const log = data.days[dk]?.byPerson[role];
    if (!log) continue;
    if (log.isRestDay) restDaysCount++;
    if (log.mood !== null) {
      moodSum += log.mood;
      moodCount++;
    }
    if (log.energy !== null) {
      energySum += log.energy;
      energyCount++;
      const wd = getMondayWeekdayIndex(dk);
      if (!weekdayEnergy[wd]) weekdayEnergy[wd] = { sum: 0, count: 0 };
      weekdayEnergy[wd].sum += log.energy;
      weekdayEnergy[wd].count++;

      const prevDk = addDays(dk, -1);
      const prevLog = prevDk !== dk ? data.days[prevDk]?.byPerson[role] : undefined;
      if (prevLog?.isRestDay) {
        postRestSum += log.energy;
        postRestCount++;
      } else {
        normalEnergySum += log.energy;
        normalEnergyCount++;
      }

      if (log.trackers.sleepHours !== null) {
        if (log.trackers.sleepHours >= 7.5) {
          goodSleepSum += log.energy;
          goodSleepCount++;
        } else if (log.trackers.sleepHours < 7) {
          shortSleepSum += log.energy;
          shortSleepCount++;
        }
      }
    }
  }

  let bestWeekday: string | null = null;
  let bestAvg = -1;
  for (const [wdStr, val] of Object.entries(weekdayEnergy)) {
    if (val.count >= 2) {
      const avg = val.sum / val.count;
      if (avg > bestAvg) {
        bestAvg = avg;
        bestWeekday = WEEKDAYS_FULL_LT[Number(wdStr)];
      }
    }
  }

  return {
    series,
    avgMood: moodCount > 0 ? Number((moodSum / moodCount).toFixed(1)) : null,
    avgEnergy: energyCount > 0 ? Number((energySum / energyCount).toFixed(1)) : null,
    loggedCount: Math.max(moodCount, energyCount),
    restDaysCount,
    bestWeekday,
    postRestEnergyBoost:
      postRestCount >= 2 && normalEnergyCount >= 2
        ? Number((postRestSum / postRestCount - normalEnergySum / normalEnergyCount).toFixed(1))
        : null,
    goodSleepEnergyAvg:
      goodSleepCount >= 2 ? Number((goodSleepSum / goodSleepCount).toFixed(1)) : null,
    shortSleepEnergyAvg:
      shortSleepCount >= 2 ? Number((shortSleepSum / shortSleepCount).toFixed(1)) : null,
  };
}
