export type ColorMode = 'dark' | 'light';

export type ThemeId =
  | 'naktinis-auksas'
  | 'arkties-stiklas'
  | 'siaures-pasvaiste'
  | 'saulelydzio-gintaras'
  | 'karaliska-alyva'
  | 'smaragdo-ramybe'
  | 'rozinis-kvarcas'
  | 'vandenyno-gelme'
  | 'grafito-monochromas'
  | 'vulkaninis-koralas';

export type PersonRole = 'as' | 'partneris';
export type VisibilityScope = 'as' | 'bendras';
export type ViewMode = 'as' | 'musu';

export type NavSection =
  | 'siandiena'
  | 'savaite'
  | 'menesiai'
  | 'metai'
  | 'atradimas'
  | 'sarasai';

export type SleepQuality = 'gilus' | 'ramus' | 'neramus';
export type TimeSlotId = 'rytas' | 'diena' | 'vakaras';
export type TaskPriority = 'normal' | 'butina' | 'skubu';
export type EveningPace = 'ramiai' | 'produktyviai' | 'intensyviai';

export interface DailyFocus {
  id: string;
  text: string;
  done: boolean;
  owner: PersonRole;
}

export type RecurrenceFrequency = 'daily' | 'weekdays' | 'weekly' | 'monthly';

export interface RecurringTaskRule {
  id: string;
  text: string;
  frequency: RecurrenceFrequency;
  daysOfWeek?: (0 | 1 | 2 | 3 | 4 | 5 | 6)[];
  dayOfMonth?: number;
  startDate: string;
  timeSlot: TimeSlotId;
  reminderTime?: string;
  priority?: TaskPriority;
  scope: VisibilityScope;
  owner: PersonRole;
  active: boolean;
  skippedDates?: Record<string, boolean>;
}

export interface DailyTask {
  id: string;
  text: string;
  done: boolean;
  scope: VisibilityScope;
  owner: PersonRole;
  timeSlot?: TimeSlotId;
  time?: string;
  reminderTime?: string;
  priority?: TaskPriority;
  sourceWeeklyId?: string;
  sourceRecurringId?: string;
}

export interface DailyHabit {
  id: string;
  title: string;
  scope: VisibilityScope;
  owner: PersonRole;
  streakDays?: number;
  isWater?: boolean;
  waterTargetL?: number;
}

export interface DailyQuote {
  id: string;
  text: string;
  author: string;
  scope: VisibilityScope;
  owner: PersonRole;
}

export interface TrackerSettings {
  water: boolean;
  sleep: boolean;
  supplements: boolean;
  waterGoal: number;
  supplementList: string[];
}

export interface DayTrackers {
  waterGlasses: number;
  sleepHours: number | null;
  sleepQuality: SleepQuality | null;
  supplementsTaken: Record<string, boolean>;
}

export interface PersonDayLog {
  isRestDay: boolean;
  mood: number | null;
  energy: number | null;
  note: string;
  focuses: DailyFocus[];
  trackers: DayTrackers;
  habitsDone?: Record<string, boolean>;
  waterLiters?: number;
  dailyInsight?: string;
  eveningPace?: EveningPace | null;
  eveningBestWin?: string;
  eveningCompleted?: boolean;
}

export interface DayRecord {
  date: string;
  byPerson: Record<PersonRole, PersonDayLog>;
  tasks: DailyTask[];
}

export interface QuarterMilestone {
  id: string;
  text: string;
  done: boolean;
}

export interface QuarterCamp {
  quarter: 1 | 2 | 3 | 4;
  campName: string;
  periodLabel: string;
  intention: string;
  milestones: QuarterMilestone[];
}

export interface MountainPlan {
  summitTitle: string;
  summitNote: string;
  camps: [QuarterCamp, QuarterCamp, QuarterCamp, QuarterCamp];
}

export interface MonthFocus {
  id: string;
  text: string;
  done: boolean;
  scope: VisibilityScope;
  owner: PersonRole;
}

export interface MonthPhoto {
  id: string;
  caption: string;
  date: string;
  imageUrl: string;
  owner: PersonRole;
  scope: VisibilityScope;
  isNoteCard?: boolean;
  boardX?: number;
  boardY?: number;
  boardScale?: number;
  boardAngle?: number;
  boardZ?: number;
}

export type YearSpanKind = 'kelione' | 'projektas' | 'ivykis' | 'poilsis' | 'svente';

export interface YearSpanEvent {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  kind: YearSpanKind;
  scope: VisibilityScope;
  owner: PersonRole;
}

export interface MonthRetrospective {
  wins: string;
  lessons: string;
  carryForward: string;
  letGo: string;
  wordOfMonth: string;
}

export interface MonthPlan {
  month: number;
  intentionByPerson: Record<PersonRole, string>;
  sharedIntention: string;
  focuses: MonthFocus[];
  photos: MonthPhoto[];
  retrospectiveByPerson: Record<PersonRole, MonthRetrospective>;
}

export interface WeeklyItem {
  id: string;
  weekKey: string;
  dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  timeHint: string;
  done: boolean;
  scope: VisibilityScope;
  owner: PersonRole;
}

export type LifeAreaId =
  | 'sveikata'
  | 'santykiai'
  | 'karjera'
  | 'finansai'
  | 'kuryba'
  | 'poilsis'
  | 'aplinka'
  | 'ramybe';

export interface LifeWheelSnapshot {
  id: string;
  label: string;
  date: string;
  scores: Record<LifeAreaId, number>;
}

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  prompt: string;
  content: string;
  mood: number | null;
  scope: VisibilityScope;
  owner: PersonRole;
  updatedAt: string;
}

export type SharedListCategory =
  | 'pirkiniai'
  | 'keliones'
  | 'filmai_knygos'
  | 'pastabos';

export interface SharedListItem {
  id: string;
  category: SharedListCategory;
  title: string;
  details: string;
  tag: string;
  done: boolean;
  quantity?: number;
  unit?: string;
  scope: VisibilityScope;
  owner: PersonRole;
  createdAt: string;
}

export interface PartnerPing {
  id: string;
  from: PersonRole;
  to: PersonRole;
  message: string;
  createdAt: string;
  seenAt?: string;
}

export interface PushSubscriptionRecord {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  deviceLabel: string;
  updatedAt: string;
}

export type PeriodicReminderFilter = 'important' | 'all';

export interface PeriodicReminderSettings {
  enabled: boolean;
  intervalHours: 1 | 2 | 3 | 4;
  startHour: number;
  endHour: number;
  filter: PeriodicReminderFilter;
}

export interface AppData {
  version: number;
  isDemoData: boolean;
  updatedAt: string;
  profileNames: Record<PersonRole, string>;
  scopeLabels?: Record<VisibilityScope, string>;
  trackerSettings: Record<PersonRole, TrackerSettings>;
  days: Record<string, DayRecord>;
  mountain: {
    personalByPerson: Record<PersonRole, MountainPlan>;
    shared: MountainPlan;
  };
  months: Record<number, MonthPlan>;
  yearEvents: YearSpanEvent[];
  weeklyItems: WeeklyItem[];
  lifeWheelByPerson: Record<
    PersonRole,
    {
      current: Record<LifeAreaId, number>;
      snapshots: LifeWheelSnapshot[];
    }
  >;
  journal: JournalEntry[];
  lists: SharedListItem[];
  habits?: DailyHabit[];
  recurringTasks?: RecurringTaskRule[];
  customQuotes?: DailyQuote[];
  partnerCheersSent?: Record<string, boolean>;
  partnerPings?: PartnerPing[];
  pushSubscriptions?: Partial<Record<PersonRole, PushSubscriptionRecord[]>>;
  periodicReminderByPerson?: Partial<Record<PersonRole, PeriodicReminderSettings>>;
}

export type SyncStatus = 'local' | 'auth_required' | 'connecting' | 'synced' | 'offline' | 'error';

export interface SyncConfig {
  roomCode: string;
  role: PersonRole;
}
