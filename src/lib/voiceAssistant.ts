import {
  AppData,
  LifeAreaId,
  PersonRole,
  RecurrenceFrequency,
  SharedListCategory,
  SleepQuality,
  TaskPriority,
  TimeSlotId,
  ViewMode,
  VisibilityScope,
  YearSpanKind,
} from '../types';
import { getDefault2027Today, getMondayWeekdayIndex, getWeekKeyForDate, parseDateKey } from './dates2027';
import { formatRecurrenceLabel } from './recurringTasks';
import { getDayRecord } from './rhythm';
import { createId } from './storage';

export type VoiceAction =
  | {
      type: 'add_task';
      text: string;
      date?: string;
      timeSlot?: TimeSlotId;
      reminderTime?: string;
      priority?: TaskPriority;
      scope?: VisibilityScope;
    }
  | {
      type: 'add_recurring_task';
      text: string;
      frequency?: RecurrenceFrequency;
      daysOfWeek?: number[];
      dayOfMonth?: number;
      startDate?: string;
      timeSlot?: TimeSlotId;
      reminderTime?: string;
      priority?: TaskPriority;
      scope?: VisibilityScope;
    }
  | {
      type: 'complete_task';
      taskId?: string;
      matchText: string;
      date?: string;
    }
  | {
      type: 'add_focus';
      text: string;
      date?: string;
    }
  | {
      type: 'log_trackers';
      date?: string;
      waterGlassesDelta?: number;
      waterLitersDelta?: number;
      sleepHours?: number;
      sleepQuality?: SleepQuality;
      mood?: number;
      energy?: number;
      note?: string;
      isRestDay?: boolean;
    }
  | {
      type: 'toggle_habit';
      date?: string;
      habitId?: string;
      title: string;
    }
  | {
      type: 'add_list_item';
      category?: SharedListCategory;
      title: string;
      details?: string;
      quantity?: number;
      unit?: string;
      tag?: string;
      scope?: VisibilityScope;
    }
  | {
      type: 'add_weekly_item';
      title: string;
      date?: string;
      timeHint?: string;
      scope?: VisibilityScope;
    }
  | {
      type: 'add_year_event';
      title: string;
      startDate?: string;
      endDate?: string;
      kind?: YearSpanKind;
      scope?: VisibilityScope;
    }
  | {
      type: 'add_month_focus';
      month: number;
      text: string;
      scope?: VisibilityScope;
    }
  | {
      type: 'set_month_intention';
      month: number;
      text: string;
      scope?: VisibilityScope;
    }
  | {
      type: 'add_quote';
      text: string;
      author?: string;
      scope?: VisibilityScope;
    }
  | {
      type: 'add_journal';
      date?: string;
      title: string;
      content: string;
      mood?: number;
      scope?: VisibilityScope;
    }
  | {
      type: 'send_partner_ping';
      message: string;
    }
  | {
      type: 'update_life_wheel';
      area: LifeAreaId;
      score: number;
    }
  | {
      type: 'add_mountain_milestone';
      quarter: 1 | 2 | 3 | 4;
      text: string;
      scope?: VisibilityScope;
    };

export interface VoiceAssistantResponse {
  ok: boolean;
  summary?: string;
  actions?: VoiceAction[];
  error?: string;
}

const PUSH_API_URL = (import.meta.env.VITE_PUSH_API_URL ?? '').trim();
const PUSH_API_SECRET = (import.meta.env.VITE_PUSH_API_SECRET ?? '').trim();

function resolveVoiceApiUrl(): string {
  const explicit = (import.meta.env.VITE_VOICE_API_URL ?? '').trim();
  if (explicit) return explicit;
  if (PUSH_API_URL) return PUSH_API_URL.replace(/\/api\/send-push\/?$/i, '/api/voice-assistant');
  if (typeof window !== 'undefined' && /\.vercel\.app$/i.test(window.location.hostname)) {
    return '/api/voice-assistant';
  }
  return 'https://2027-planas.vercel.app/api/voice-assistant';
}

const VOICE_API_URL = resolveVoiceApiUrl();

const MAX_503_RETRIES = 3;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function parseVoiceWithGemini(params: {
  text: string;
  todayDate: string;
  selectedDate: string;
  role: PersonRole;
  viewMode: ViewMode;
  partnerName: string;
  existingHabits: { id: string; title: string }[];
  existingTodayTasks: { id: string; text: string; done: boolean }[];
}): Promise<VoiceAssistantResponse> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (PUSH_API_SECRET) {
      headers['x-push-secret'] = PUSH_API_SECRET;
    }
    const body = JSON.stringify(params);

    let res: Response | null = null;
    for (let attempt = 0; attempt <= MAX_503_RETRIES; attempt += 1) {
      res = await fetch(VOICE_API_URL, {
        method: 'POST',
        headers,
        body,
      });
      if (res.status === 503 && attempt < MAX_503_RETRIES) {
        await sleep(600 * (attempt + 1));
        continue;
      }
      break;
    }

    if (!res) {
      return {
        ok: false,
        error: 'Nepavyko susisiekti su balso asistento serveriu. Patikrinkite interneto ryšį.',
      };
    }

    const json = (await res.json().catch(() => ({}))) as VoiceAssistantResponse;
    if (!res.ok || !json.ok) {
      const fallbackError =
        res.status === 503
          ? 'Gemini serveris šiuo metu perkrautas (503). Pabandykite dar kartą po kelių sekundžių.'
          : `Serverio klaida (${res.status}). Patikrinkite, ar Vercel atnaujintas.`;
      return {
        ok: false,
        error: json.error || fallbackError,
      };
    }
    return {
      ok: true,
      summary: json.summary || 'Paruošta!',
      actions: Array.isArray(json.actions) ? json.actions : [],
    };
  } catch {
    return {
      ok: false,
      error: 'Nepavyko susisiekti su balso asistento serveriu. Patikrinkite interneto ryšį.',
    };
  }
}

function normalizeDateKey(raw: string | undefined, fallback: string): string {
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

function normalizeTime(raw: string | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const m = raw.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return undefined;
  const h = Math.max(0, Math.min(23, Number(m[1])));
  const min = Math.max(0, Math.min(59, Number(m[2])));
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

function inferTimeSlot(slot: TimeSlotId | undefined, time: string | undefined): TimeSlotId {
  if (slot === 'rytas' || slot === 'diena' || slot === 'vakaras') return slot;
  if (time) {
    const h = Number(time.slice(0, 2));
    if (h < 12) return 'rytas';
    if (h >= 18) return 'vakaras';
  }
  return 'diena';
}

function normalizeScope(scope: VisibilityScope | undefined, defaultScope: VisibilityScope): VisibilityScope {
  return scope === 'bendras' || scope === 'as' ? scope : defaultScope;
}

const VALID_AREAS: LifeAreaId[] = [
  'sveikata',
  'santykiai',
  'karjera',
  'finansai',
  'kuryba',
  'poilsis',
  'aplinka',
  'ramybe',
];

const AREA_LABELS: Record<LifeAreaId, string> = {
  sveikata: 'Sveikata',
  santykiai: 'Santykiai',
  karjera: 'Karjera',
  finansai: 'Finansai',
  kuryba: 'Kūryba',
  poilsis: 'Poilsis',
  aplinka: 'Aplinka',
  ramybe: 'Ramybė',
};

const CATEGORY_LABELS: Record<SharedListCategory, string> = {
  pirkiniai: 'Pirkiniai',
  keliones: 'Kelionės',
  filmai_knygos: 'Filmai / knygos',
  pastabos: 'Pastabos',
};

const SLOT_LABELS: Record<TimeSlotId, string> = {
  rytas: 'Rytas',
  diena: 'Diena',
  vakaras: 'Vakaras',
};

export interface VoiceActionDescription {
  badge: string;
  title: string;
  meta: string;
}

export function describeVoiceAction(action: VoiceAction, selectedDate: string): VoiceActionDescription {
  switch (action.type) {
    case 'add_task': {
      const date = normalizeDateKey(action.date, selectedDate);
      const time = normalizeTime(action.reminderTime);
      const slot = inferTimeSlot(action.timeSlot, time);
      const parts = [date, SLOT_LABELS[slot]];
      if (time) parts.push(`priminimas ${time}`);
      if (action.priority === 'skubu') parts.push('Skubu');
      else if (action.priority === 'butina') parts.push('Svarbu');
      if (action.scope === 'bendras') parts.push('Mūsų');
      return { badge: 'Užduotis', title: action.text, meta: parts.join(' · ') };
    }
    case 'add_recurring_task': {
      const startDate = normalizeDateKey(action.startDate, selectedDate);
      const time = normalizeTime(action.reminderTime);
      const frequency: RecurrenceFrequency =
        action.frequency === 'daily' ||
        action.frequency === 'weekdays' ||
        action.frequency === 'weekly' ||
        action.frequency === 'monthly'
          ? action.frequency
          : 'weekly';
      const daysOfWeek = Array.isArray(action.daysOfWeek)
        ? (action.daysOfWeek.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) as (0 | 1 | 2 | 3 | 4 | 5 | 6)[])
        : undefined;
      const dayOfMonth =
        typeof action.dayOfMonth === 'number' && Number.isFinite(action.dayOfMonth)
          ? Math.max(1, Math.min(31, Math.round(action.dayOfMonth)))
          : undefined;
      const parts = [formatRecurrenceLabel({ frequency, daysOfWeek, dayOfMonth, startDate })];
      if (time) parts.push(`priminimas ${time}`);
      if (action.scope === 'bendras') parts.push('Mūsų');
      return { badge: 'Pasikartojanti', title: action.text, meta: parts.join(' · ') };
    }
    case 'complete_task':
      return {
        badge: 'Atlikta',
        title: action.matchText,
        meta: normalizeDateKey(action.date, selectedDate),
      };
    case 'add_focus':
      return {
        badge: 'Fokusas',
        title: action.text,
        meta: normalizeDateKey(action.date, selectedDate),
      };
    case 'log_trackers': {
      const bits: string[] = [];
      if (action.waterGlassesDelta) bits.push(`+${action.waterGlassesDelta} stikl. vandens`);
      if (action.waterLitersDelta) bits.push(`+${action.waterLitersDelta} l vandens`);
      if (typeof action.sleepHours === 'number') bits.push(`miegas ${action.sleepHours} val.`);
      if (typeof action.mood === 'number') bits.push(`nuotaika ${action.mood}/5`);
      if (typeof action.energy === 'number') bits.push(`energija ${action.energy}/5`);
      if (action.isRestDay === true) bits.push('poilsio diena');
      if (action.note) bits.push(action.note);
      return {
        badge: 'Dienos ritmas',
        title: bits.join(', ') || 'Atnaujinti dienos sekikliai',
        meta: normalizeDateKey(action.date, selectedDate),
      };
    }
    case 'toggle_habit':
      return {
        badge: 'Įprotis',
        title: action.title,
        meta: `Pažymėti atliktu · ${normalizeDateKey(action.date, selectedDate)}`,
      };
    case 'add_list_item': {
      const cat = action.category && CATEGORY_LABELS[action.category] ? action.category : 'pirkiniai';
      const qty = action.quantity ? `${action.quantity}${action.unit ? ` ${action.unit}` : ''}` : '';
      const meta = [CATEGORY_LABELS[cat], qty, action.details].filter(Boolean).join(' · ');
      return { badge: CATEGORY_LABELS[cat], title: action.title, meta };
    }
    case 'add_weekly_item':
      return {
        badge: 'Savaitė',
        title: action.title,
        meta: [normalizeDateKey(action.date, selectedDate), action.timeHint].filter(Boolean).join(' · '),
      };
    case 'add_year_event':
      return {
        badge: 'Metų įvykis',
        title: action.title,
        meta: `${normalizeDateKey(action.startDate, selectedDate)} → ${normalizeDateKey(action.endDate, normalizeDateKey(action.startDate, selectedDate))}`,
      };
    case 'add_month_focus':
      return { badge: 'Mėnesio fokusas', title: action.text, meta: `${action.month} mėnuo` };
    case 'set_month_intention':
      return { badge: 'Mėnesio intencija', title: action.text, meta: `${action.month} mėnuo` };
    case 'add_quote':
      return {
        badge: 'Citata',
        title: `„${action.text}“`,
        meta: action.author?.trim() || 'Asmeninis asistentas',
      };
    case 'add_journal':
      return {
        badge: 'Dienoraštis',
        title: action.title || 'Dienos įrašas',
        meta: `${normalizeDateKey(action.date, selectedDate)} · ${action.content.slice(0, 70)}`,
      };
    case 'send_partner_ping':
      return {
        badge: 'Žinutė partneriui',
        title: action.message.replace(/⏰/g, '').trim(),
        meta: 'Išsiųsti pranešimą',
      };
    case 'update_life_wheel':
      return {
        badge: 'Gyvenimo ratas',
        title: `${AREA_LABELS[action.area] || action.area}: ${action.score}/10`,
        meta: 'Atnaujinti įvertinimą',
      };
    case 'add_mountain_milestone':
      return {
        badge: 'Metų tikslas',
        title: action.text,
        meta: `${action.quarter} ketvirtis`,
      };
  }
}

export function applyVoiceActions(
  prev: AppData,
  actions: VoiceAction[],
  ctx: { role: PersonRole; viewMode: ViewMode; selectedDate: string }
): { nextData: AppData; partnerMessagesToPush: string[]; appliedCount: number } {
  const otherRole: PersonRole = ctx.role === 'as' ? 'partneris' : 'as';
  const defaultScope: VisibilityScope = ctx.viewMode === 'musu' ? 'bendras' : 'as';
  const fallbackDate = ctx.selectedDate || getDefault2027Today();
  const partnerMessagesToPush: string[] = [];

  let next: AppData = {
    ...prev,
    days: { ...prev.days },
    months: { ...prev.months },
    lists: [...prev.lists],
    weeklyItems: [...prev.weeklyItems],
    yearEvents: [...(prev.yearEvents ?? [])],
    habits: [...(prev.habits ?? [])],
    recurringTasks: [...(prev.recurringTasks ?? [])],
    customQuotes: [...(prev.customQuotes ?? [])],
    journal: [...prev.journal],
    partnerPings: [...(prev.partnerPings ?? [])],
    mountain: {
      personalByPerson: { ...prev.mountain.personalByPerson },
      shared: {
        ...prev.mountain.shared,
        camps: [...prev.mountain.shared.camps] as AppData['mountain']['shared']['camps'],
      },
    },
    lifeWheelByPerson: { ...prev.lifeWheelByPerson },
  };

  let appliedCount = 0;

  for (const action of actions) {
    switch (action.type) {
      case 'add_task': {
        const text = action.text?.trim();
        if (!text) break;
        const dateKey = normalizeDateKey(action.date, fallbackDate);
        const rec = getDayRecord(next, dateKey);
        const reminderTime = normalizeTime(action.reminderTime);
        const timeSlot = inferTimeSlot(action.timeSlot, reminderTime);
        const priority: TaskPriority =
          action.priority === 'skubu' || action.priority === 'butina' ? action.priority : 'normal';
        const scope = normalizeScope(action.scope, defaultScope);

        next.days[dateKey] = {
          ...rec,
          tasks: [
            ...rec.tasks,
            {
              id: createId('t'),
              text,
              done: false,
              scope,
              owner: ctx.role,
              timeSlot,
              reminderTime,
              priority,
            },
          ],
        };
        appliedCount++;
        break;
      }

      case 'add_recurring_task': {
        const text = action.text?.trim();
        if (!text) break;
        const startDate = normalizeDateKey(action.startDate, fallbackDate);
        const reminderTime = normalizeTime(action.reminderTime);
        const timeSlot = inferTimeSlot(action.timeSlot, reminderTime);
        const priority: TaskPriority =
          action.priority === 'skubu' || action.priority === 'butina' ? action.priority : 'normal';
        const scope = normalizeScope(action.scope, defaultScope);
        const frequency: RecurrenceFrequency =
          action.frequency === 'daily' ||
          action.frequency === 'weekdays' ||
          action.frequency === 'weekly' ||
          action.frequency === 'monthly'
            ? action.frequency
            : 'weekly';
        const validDays = Array.isArray(action.daysOfWeek)
          ? Array.from(
              new Set(action.daysOfWeek.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
            ).sort((a, b) => a - b) as (0 | 1 | 2 | 3 | 4 | 5 | 6)[]
          : [];
        const daysOfWeek =
          frequency === 'weekly'
            ? validDays.length > 0
              ? validDays
              : [getMondayWeekdayIndex(startDate)]
            : undefined;
        const dayOfMonth =
          frequency === 'monthly'
            ? typeof action.dayOfMonth === 'number' && Number.isFinite(action.dayOfMonth)
              ? Math.max(1, Math.min(31, Math.round(action.dayOfMonth)))
              : parseDateKey(startDate).day
            : undefined;

        next.recurringTasks = [
          ...(next.recurringTasks ?? []),
          {
            id: createId('rec'),
            text,
            frequency,
            daysOfWeek,
            dayOfMonth,
            startDate,
            timeSlot,
            reminderTime,
            priority,
            scope,
            owner: ctx.role,
            active: true,
          },
        ];
        appliedCount++;
        break;
      }

      case 'complete_task': {
        const dateKey = normalizeDateKey(action.date, fallbackDate);
        const rec = getDayRecord(next, dateKey);
        const needle = (action.matchText || '').trim().toLowerCase();
        let matched = false;
        const updatedTasks = rec.tasks.map((t) => {
          if (matched) return t;
          const byId = action.taskId && t.id === action.taskId;
          const byText = needle && t.text.toLowerCase().includes(needle);
          if (byId || byText) {
            matched = true;
            return { ...t, done: true };
          }
          return t;
        });
        if (matched) {
          next.days[dateKey] = { ...rec, tasks: updatedTasks };
          appliedCount++;
        }
        break;
      }

      case 'add_focus': {
        const text = action.text?.trim();
        if (!text) break;
        const dateKey = normalizeDateKey(action.date, fallbackDate);
        const rec = getDayRecord(next, dateKey);
        const log = rec.byPerson[ctx.role];
        if (log.focuses.length >= 3) break;
        next.days[dateKey] = {
          ...rec,
          byPerson: {
            ...rec.byPerson,
            [ctx.role]: {
              ...log,
              focuses: [
                ...log.focuses,
                { id: createId('f'), text, done: false, owner: ctx.role },
              ],
            },
          },
        };
        appliedCount++;
        break;
      }

      case 'log_trackers': {
        const dateKey = normalizeDateKey(action.date, fallbackDate);
        const rec = getDayRecord(next, dateKey);
        const log = rec.byPerson[ctx.role];
        const nextTrackers = { ...log.trackers };
        let nextWaterLiters = log.waterLiters ?? 0;

        if (typeof action.waterGlassesDelta === 'number' && Number.isFinite(action.waterGlassesDelta)) {
          nextTrackers.waterGlasses = Math.max(0, nextTrackers.waterGlasses + Math.round(action.waterGlassesDelta));
        }
        if (typeof action.waterLitersDelta === 'number' && Number.isFinite(action.waterLitersDelta)) {
          nextWaterLiters = Math.max(0, Math.round((nextWaterLiters + action.waterLitersDelta) * 100) / 100);
        }
        if (typeof action.sleepHours === 'number' && Number.isFinite(action.sleepHours)) {
          nextTrackers.sleepHours = Math.max(0, Math.min(24, action.sleepHours));
        }
        if (action.sleepQuality === 'gilus' || action.sleepQuality === 'ramus' || action.sleepQuality === 'neramus') {
          nextTrackers.sleepQuality = action.sleepQuality;
        }

        const nextLog = {
          ...log,
          trackers: nextTrackers,
          waterLiters: nextWaterLiters,
          mood:
            typeof action.mood === 'number' && action.mood >= 1 && action.mood <= 5
              ? Math.round(action.mood)
              : log.mood,
          energy:
            typeof action.energy === 'number' && action.energy >= 1 && action.energy <= 5
              ? Math.round(action.energy)
              : log.energy,
          isRestDay: typeof action.isRestDay === 'boolean' ? action.isRestDay : log.isRestDay,
          note: action.note?.trim()
            ? log.note
              ? `${log.note}\n${action.note.trim()}`
              : action.note.trim()
            : log.note,
        };

        next.days[dateKey] = {
          ...rec,
          byPerson: { ...rec.byPerson, [ctx.role]: nextLog },
        };
        appliedCount++;
        break;
      }

      case 'toggle_habit': {
        const title = action.title?.trim();
        if (!title) break;
        const dateKey = normalizeDateKey(action.date, fallbackDate);
        const existing = (next.habits ?? []).find(
          (h) =>
            (action.habitId && h.id === action.habitId) ||
            h.title.toLowerCase().includes(title.toLowerCase())
        );
        let habitId = existing?.id;
        if (!habitId) {
          habitId = createId('hab');
          next.habits = [
            ...(next.habits ?? []),
            { id: habitId, title, scope: defaultScope, owner: ctx.role },
          ];
        }
        const rec = getDayRecord(next, dateKey);
        const log = rec.byPerson[ctx.role];
        next.days[dateKey] = {
          ...rec,
          byPerson: {
            ...rec.byPerson,
            [ctx.role]: {
              ...log,
              habitsDone: { ...(log.habitsDone ?? {}), [habitId]: true },
            },
          },
        };
        appliedCount++;
        break;
      }

      case 'add_list_item': {
        const title = action.title?.trim();
        if (!title) break;
        const category: SharedListCategory =
          action.category === 'pirkiniai' ||
          action.category === 'keliones' ||
          action.category === 'filmai_knygos' ||
          action.category === 'pastabos'
            ? action.category
            : 'pirkiniai';
        const scope = normalizeScope(action.scope, category === 'pirkiniai' ? 'bendras' : defaultScope);
        next.lists = [
          {
            id: createId('lst'),
            category,
            title,
            details: action.details?.trim() || '',
            tag: action.tag?.trim() || '',
            done: false,
            quantity: typeof action.quantity === 'number' && action.quantity > 0 ? action.quantity : undefined,
            unit: action.unit?.trim() || undefined,
            scope,
            owner: ctx.role,
            createdAt: new Date().toISOString(),
          },
          ...next.lists,
        ];
        appliedCount++;
        break;
      }

      case 'add_weekly_item': {
        const title = action.title?.trim();
        if (!title) break;
        const dateKey = normalizeDateKey(action.date, fallbackDate);
        const weekKey = getWeekKeyForDate(dateKey);
        const dayIndex = getMondayWeekdayIndex(dateKey) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
        next.weeklyItems = [
          ...next.weeklyItems,
          {
            id: createId('wk'),
            weekKey,
            dayIndex,
            title,
            timeHint: action.timeHint?.trim() || '',
            done: false,
            scope: normalizeScope(action.scope, defaultScope),
            owner: ctx.role,
          },
        ];
        appliedCount++;
        break;
      }

      case 'add_year_event': {
        const title = action.title?.trim();
        if (!title) break;
        const startDate = normalizeDateKey(action.startDate, fallbackDate);
        const endDate = normalizeDateKey(action.endDate, startDate);
        const kind: YearSpanKind =
          action.kind === 'kelione' ||
          action.kind === 'projektas' ||
          action.kind === 'ivykis' ||
          action.kind === 'poilsis' ||
          action.kind === 'svente'
            ? action.kind
            : 'ivykis';
        next.yearEvents = [
          ...next.yearEvents,
          {
            id: createId('ye'),
            title,
            startDate,
            endDate: endDate >= startDate ? endDate : startDate,
            kind,
            scope: normalizeScope(action.scope, defaultScope),
            owner: ctx.role,
          },
        ];
        appliedCount++;
        break;
      }

      case 'add_month_focus': {
        const text = action.text?.trim();
        const m = Math.max(1, Math.min(12, Math.round(Number(action.month) || 1)));
        if (!text || !next.months[m]) break;
        const mp = next.months[m];
        next.months[m] = {
          ...mp,
          focuses: [
            ...mp.focuses,
            {
              id: createId('mf'),
              text,
              done: false,
              scope: normalizeScope(action.scope, defaultScope),
              owner: ctx.role,
            },
          ],
        };
        appliedCount++;
        break;
      }

      case 'set_month_intention': {
        const text = action.text?.trim();
        const m = Math.max(1, Math.min(12, Math.round(Number(action.month) || 1)));
        if (!text || !next.months[m]) break;
        const mp = next.months[m];
        const scope = normalizeScope(action.scope, defaultScope);
        next.months[m] =
          scope === 'bendras'
            ? { ...mp, sharedIntention: text }
            : {
                ...mp,
                intentionByPerson: { ...mp.intentionByPerson, [ctx.role]: text },
              };
        appliedCount++;
        break;
      }

      case 'add_quote': {
        const text = action.text?.trim();
        if (!text) break;
        next.customQuotes = [
          {
            id: createId('q'),
            text,
            author: action.author?.trim() || 'Asmeninis asistentas',
            scope: normalizeScope(action.scope, defaultScope),
            owner: ctx.role,
          },
          ...(next.customQuotes ?? []),
        ];
        appliedCount++;
        break;
      }

      case 'add_journal': {
        const content = action.content?.trim();
        if (!content) break;
        const dateKey = normalizeDateKey(action.date, fallbackDate);
        next.journal = [
          {
            id: createId('j'),
            date: dateKey,
            title: action.title?.trim() || 'Balso užrašas',
            prompt: '',
            content,
            mood:
              typeof action.mood === 'number' && action.mood >= 1 && action.mood <= 5
                ? Math.round(action.mood)
                : null,
            scope: normalizeScope(action.scope, defaultScope),
            owner: ctx.role,
            updatedAt: new Date().toISOString(),
          },
          ...next.journal,
        ];
        appliedCount++;
        break;
      }

      case 'send_partner_ping': {
        // Svarbu: NIEKADA nedėti ⏰ emoji į partnerio žinutes (MacroDroid žadintuvo taisyklė)
        const message = (action.message || '').replace(/⏰/g, '').trim();
        if (!message) break;
        next.partnerPings = [
          {
            id: createId('png'),
            from: ctx.role,
            to: otherRole,
            message,
            createdAt: new Date().toISOString(),
          },
          ...(next.partnerPings ?? []).slice(0, 29),
        ];
        partnerMessagesToPush.push(message);
        appliedCount++;
        break;
      }

      case 'update_life_wheel': {
        if (!VALID_AREAS.includes(action.area)) break;
        const score = Math.max(1, Math.min(10, Math.round(Number(action.score) || 5)));
        const wheel = next.lifeWheelByPerson[ctx.role];
        if (!wheel) break;
        next.lifeWheelByPerson[ctx.role] = {
          ...wheel,
          current: { ...wheel.current, [action.area]: score },
        };
        appliedCount++;
        break;
      }

      case 'add_mountain_milestone': {
        const text = action.text?.trim();
        const q = Math.max(1, Math.min(4, Math.round(Number(action.quarter) || 1))) as 1 | 2 | 3 | 4;
        if (!text) break;
        const scope = normalizeScope(action.scope, defaultScope);
        const targetPlan =
          scope === 'bendras' ? next.mountain.shared : next.mountain.personalByPerson[ctx.role];
        const updatedCamps = targetPlan.camps.map((c) =>
          c.quarter === q
            ? {
                ...c,
                milestones: [...c.milestones, { id: createId('ms'), text, done: false }],
              }
            : c
        ) as AppData['mountain']['shared']['camps'];

        if (scope === 'bendras') {
          next.mountain.shared = { ...targetPlan, camps: updatedCamps };
        } else {
          next.mountain.personalByPerson[ctx.role] = { ...targetPlan, camps: updatedCamps };
        }
        appliedCount++;
        break;
      }
    }
  }

  return { nextData: next, partnerMessagesToPush, appliedCount };
}
