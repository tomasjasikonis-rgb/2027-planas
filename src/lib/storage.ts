import {
  AppData,
  ColorMode,
  PeriodicReminderSettings,
  PersonRole,
  SyncConfig,
  ThemeId,
  VisibilityScope,
} from '../types';
import { createDemoAppData, createEmptyAppData, DEFAULT_CUSTOM_QUOTES, DEFAULT_HABITS } from './demoData';

export const DEFAULT_SCOPE_LABELS: Record<VisibilityScope, string> = {
  as: 'Aš',
  bendras: 'Mūsų',
};

const DATA_KEY = 'aiskumo_metai_2027_data_v1';
const THEME_KEY = 'aiskumo_metai_2027_theme_v2';
const LEGACY_THEME_KEY = 'aiskumo_metai_2027_theme_v1';
const MODE_KEY = 'aiskumo_metai_2027_mode_v1';
const SYNC_KEY = 'aiskumo_metai_2027_sync_v1';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  darkThemeColor: string;
  lightThemeColor: string;
  darkPreview: string;
  lightPreview: string;
  darkSwatches: [string, string, string];
  lightSwatches: [string, string, string];
}

export const THEMES: ThemeMeta[] = [
  {
    id: 'naktinis-auksas',
    name: 'Karališkas auksas',
    description: 'Naktinė mėlyna · šiltas auksas',
    darkThemeColor: '#101927',
    lightThemeColor: '#f6f2e9',
    darkPreview: 'linear-gradient(135deg, #101927 0%, #1d2d45 60%, #312c2a 100%)',
    lightPreview: 'linear-gradient(135deg, #f5eedf 0%, #fdfbf5 55%, #f2e5d4 100%)',
    darkSwatches: ['#101927', '#e1c866', '#df7b96'],
    lightSwatches: ['#f6f2e9', '#a6781e', '#b53d60'],
  },
  {
    id: 'arkties-stiklas',
    name: 'Arkties stiklas',
    description: 'Šviesiai mėlyna · ledo safyras',
    darkThemeColor: '#071225',
    lightThemeColor: '#e7f2ff',
    darkPreview: 'linear-gradient(135deg, #071225 0%, #122c57 55%, #23204d 100%)',
    lightPreview: 'linear-gradient(135deg, #d6ebff 0%, #eef6ff 55%, #e3e6ff 100%)',
    darkSwatches: ['#071225', '#38bdf8', '#f472b6'],
    lightSwatches: ['#e7f2ff', '#0284c7', '#c6396b'],
  },
  {
    id: 'siaures-pasvaiste',
    name: 'Šiaurės pašvaistė',
    description: 'Aurora mėta · violetinis šydas',
    darkThemeColor: '#08151d',
    lightThemeColor: '#eaf9f6',
    darkPreview: 'linear-gradient(135deg, #072226 0%, #133b42 52%, #2f1b4d 100%)',
    lightPreview: 'linear-gradient(135deg, #d1faf2 0%, #eefcf9 52%, #efe4ff 100%)',
    darkSwatches: ['#08151d', '#2dd4bf', '#f472b6'],
    lightSwatches: ['#eaf9f6', '#0d9488', '#c83d76'],
  },
  {
    id: 'saulelydzio-gintaras',
    name: 'Saulėlydžio gintaras',
    description: 'Šiltas gintaras · degintas varis',
    darkThemeColor: '#1a110e',
    lightThemeColor: '#fff5ec',
    darkPreview: 'linear-gradient(135deg, #1d120e 0%, #442318 55%, #3d1826 100%)',
    lightPreview: 'linear-gradient(135deg, #ffe5cc 0%, #fff6ee 55%, #ffe2ed 100%)',
    darkSwatches: ['#1a110e', '#fb923c', '#f4729b'],
    lightSwatches: ['#fff5ec', '#d95d16', '#be185d'],
  },
  {
    id: 'karaliska-alyva',
    name: 'Karališka alyva',
    description: 'Kosminė violetinė · levanda',
    darkThemeColor: '#110c21',
    lightThemeColor: '#f3effe',
    darkPreview: 'linear-gradient(135deg, #110c21 0%, #2a1d54 55%, #3f1b4d 100%)',
    lightPreview: 'linear-gradient(135deg, #e7dcff 0%, #f5f1ff 55%, #fce5f3 100%)',
    darkSwatches: ['#110c21', '#a78bfa', '#f472b6'],
    lightSwatches: ['#f3effe', '#7c3aed', '#c93b78'],
  },
  {
    id: 'smaragdo-ramybe',
    name: 'Smaragdo ramybė',
    description: 'Botaninis miškas · smaragdas',
    darkThemeColor: '#081613',
    lightThemeColor: '#eef7f2',
    darkPreview: 'linear-gradient(135deg, #081613 0%, #123c31 55%, #243326 100%)',
    lightPreview: 'linear-gradient(135deg, #d7f5e6 0%, #f0faf4 55%, #f5efd9 100%)',
    darkSwatches: ['#081613', '#34d399', '#ee7d97'],
    lightSwatches: ['#eef7f2', '#059669', '#c14467'],
  },
  {
    id: 'rozinis-kvarcas',
    name: 'Rožinis kvarcas',
    description: 'Sakura · aksominis rožinis auksas',
    darkThemeColor: '#170d16',
    lightThemeColor: '#fdf1f5',
    darkPreview: 'linear-gradient(135deg, #170d16 0%, #3d1c38 55%, #3d242a 100%)',
    lightPreview: 'linear-gradient(135deg, #fddbe7 0%, #fef4f7 55%, #fbf0da 100%)',
    darkSwatches: ['#170d16', '#f3b5c8', '#f0c97a'],
    lightSwatches: ['#fdf1f5', '#be2b67', '#b07a1c'],
  },
  {
    id: 'vandenyno-gelme',
    name: 'Vandenyno gelmė',
    description: 'Gilus turkis · akvamarino banga',
    darkThemeColor: '#061820',
    lightThemeColor: '#e6f8fb',
    darkPreview: 'linear-gradient(135deg, #061820 0%, #0d4254 55%, #163052 100%)',
    lightPreview: 'linear-gradient(135deg, #ccf3fa 0%, #edfbfc 55%, #ffe6eb 100%)',
    darkSwatches: ['#061820', '#22d3ee', '#fb7185'],
    lightSwatches: ['#e6f8fb', '#0891b2', '#e11d48'],
  },
  {
    id: 'grafito-monochromas',
    name: 'Grafito minimalas',
    description: 'Šveicariškas titanas · platina',
    darkThemeColor: '#0e1014',
    lightThemeColor: '#f1f3f6',
    darkPreview: 'linear-gradient(135deg, #0e1014 0%, #242935 58%, #343947 100%)',
    lightPreview: 'linear-gradient(135deg, #e2e7ee 0%, #f5f7fa 58%, #e9edf3 100%)',
    darkSwatches: ['#0e1014', '#e2e8f0', '#f07694'],
    lightSwatches: ['#f1f3f6', '#1f2937', '#be123c'],
  },
  {
    id: 'vulkaninis-koralas',
    name: 'Vulkaninis koralas',
    description: 'Šiltas bazaltas · modernus koralas',
    darkThemeColor: '#171112',
    lightThemeColor: '#fdf2f0',
    darkPreview: 'linear-gradient(135deg, #171112 0%, #442222 55%, #341e3a 100%)',
    lightPreview: 'linear-gradient(135deg, #ffdfd9 0%, #fef4f2 55%, #f2e4ff 100%)',
    darkSwatches: ['#171112', '#f47264', '#c084fc'],
    lightSwatches: ['#fdf2f0', '#d4473a', '#7e22ce'],
  },
];

function mapLegacyTheme(raw: string | null): ThemeId | null {
  if (!raw) return null;
  if (THEMES.some((t) => t.id === raw)) return raw as ThemeId;
  if (raw === 'gili-naktis' || raw === 'sviesi-minimal') return 'naktinis-auksas';
  if (raw === 'arkties-melyna' || raw === 'dangaus-stiklas' || raw === 'siaures-ledas') return 'arkties-stiklas';
  if (raw === 'smaragdo-miskas') return 'smaragdo-ramybe';
  if (raw === 'tamsiai-rausva') return 'rozinis-kvarcas';
  if (raw === 'pasteline') return 'karaliska-alyva';
  return null;
}

export function loadTheme(): ThemeId {
  try {
    const mapped = mapLegacyTheme(localStorage.getItem(THEME_KEY) ?? localStorage.getItem(LEGACY_THEME_KEY));
    if (mapped) return mapped;
  } catch {
    // ignore
  }
  return 'naktinis-auksas';
}

export function loadColorMode(): ColorMode {
  try {
    const raw = localStorage.getItem(MODE_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
    const legacy = localStorage.getItem(LEGACY_THEME_KEY);
    if (legacy === 'sviesi-minimal' || legacy === 'pasteline' || legacy === 'dangaus-stiklas' || legacy === 'siaures-ledas') {
      return 'light';
    }
  } catch {
    // ignore
  }
  return 'dark';
}

export function applyThemeAndMode(theme: ThemeId, mode: ColorMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // ignore
  }
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.setAttribute('data-mode', mode);
  const meta = document.querySelector('meta[name="theme-color"]');
  const found = THEMES.find((t) => t.id === theme);
  if (meta && found) {
    meta.setAttribute('content', mode === 'dark' ? found.darkThemeColor : found.lightThemeColor);
  }
}

export function loadSyncConfig(): SyncConfig {
  try {
    const raw = localStorage.getItem(SYNC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SyncConfig>;
      return {
        roomCode: typeof parsed.roomCode === 'string' ? parsed.roomCode : '',
        role: parsed.role === 'partneris' ? 'partneris' : 'as',
      };
    }
  } catch {
    // ignore
  }
  return { roomCode: '', role: 'as' };
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    localStorage.setItem(SYNC_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppData>;
      if (parsed && parsed.version === 1 && parsed.days && parsed.months && parsed.mountain) {
        const base = createEmptyAppData();
        const demoFallback = parsed.isDemoData ? createDemoAppData() : null;
        const days = { ...(parsed.days ?? {}) };
        if (demoFallback) {
          const refKey = Object.keys(demoFallback.days).find((k) => (demoFallback.days[k]?.tasks?.length ?? 0) > 0);
          if (refKey && days[refKey] && days[refKey].tasks.every((t) => !t.timeSlot)) {
            days[refKey] = demoFallback.days[refKey];
          }
        }
        return {
          ...base,
          ...parsed,
          days,
          yearEvents: Array.isArray(parsed.yearEvents) ? parsed.yearEvents : (demoFallback?.yearEvents ?? []),
          profileNames: { ...base.profileNames, ...(parsed.profileNames ?? {}) },
          scopeLabels: { ...DEFAULT_SCOPE_LABELS, ...(parsed.scopeLabels ?? {}) },
          trackerSettings: { ...base.trackerSettings, ...(parsed.trackerSettings ?? {}) },
          months: { ...base.months, ...(parsed.months ?? {}) },
          lifeWheelByPerson: { ...base.lifeWheelByPerson, ...(parsed.lifeWheelByPerson ?? {}) },
          habits: Array.isArray(parsed.habits)
            ? parsed.habits
            : parsed.isDemoData
              ? DEFAULT_HABITS.map((h) => ({ ...h }))
              : [],
          recurringTasks: Array.isArray(parsed.recurringTasks) ? parsed.recurringTasks : [],
          customQuotes: Array.isArray(parsed.customQuotes)
            ? parsed.customQuotes
            : parsed.isDemoData
              ? DEFAULT_CUSTOM_QUOTES.map((q) => ({ ...q }))
              : [],
          partnerCheersSent: parsed.partnerCheersSent ?? {},
          pushSubscriptions: parsed.pushSubscriptions ?? {},
          periodicReminderByPerson: parsed.periodicReminderByPerson ?? {},
        } as AppData;
      }
    }
  } catch {
    // fallback
  }
  const demo = createDemoAppData();
  saveAppData(demo);
  return demo;
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('Nepavyko išsaugoti duomenų į localStorage:', err);
  }
}

const BACKUP_KEY = 'aiskumo_metai_2027_backup_v1';

export interface LocalBackupRecord {
  savedAt: string;
  reason: string;
  data: AppData;
}

export function saveLocalBackup(data: AppData, reason: string): LocalBackupRecord | null {
  try {
    const record: LocalBackupRecord = {
      savedAt: new Date().toISOString(),
      reason,
      data,
    };
    localStorage.setItem(BACKUP_KEY, JSON.stringify(record));
    return record;
  } catch (err) {
    console.warn('Nepavyko sukurti automatinės atsarginės kopijos:', err);
    return null;
  }
}

export function loadLocalBackup(): LocalBackupRecord | null {
  try {
    const raw = localStorage.getItem(BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalBackupRecord>;
    if (parsed && typeof parsed.savedAt === 'string' && parsed.data && typeof parsed.data === 'object') {
      return {
        savedAt: parsed.savedAt,
        reason: typeof parsed.reason === 'string' ? parsed.reason : 'Atsarginė kopija',
        data: parsed.data as AppData,
      };
    }
  } catch {
    // ignore corrupt backup
  }
  return null;
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getRoleDisplayName(data: AppData, role: PersonRole): string {
  return data.profileNames[role]?.trim() || (role === 'as' ? 'Aš' : 'Partneris');
}

export function getScopeLabels(data: AppData): Record<VisibilityScope, string> {
  return {
    as: data.scopeLabels?.as?.trim() || DEFAULT_SCOPE_LABELS.as,
    bendras: data.scopeLabels?.bendras?.trim() || DEFAULT_SCOPE_LABELS.bendras,
  };
}

export const DEFAULT_PERIODIC_REMINDER_SETTINGS: PeriodicReminderSettings = {
  enabled: true,
  intervalHours: 2,
  startHour: 9,
  endHour: 21,
  filter: 'important',
};

export function getPeriodicReminderSettings(
  data: AppData,
  role: PersonRole
): PeriodicReminderSettings {
  const raw = data.periodicReminderByPerson?.[role];
  const interval = raw?.intervalHours;
  const startHour =
    typeof raw?.startHour === 'number' && Number.isFinite(raw.startHour)
      ? Math.max(0, Math.min(23, Math.floor(raw.startHour)))
      : DEFAULT_PERIODIC_REMINDER_SETTINGS.startHour;
  const rawEnd =
    typeof raw?.endHour === 'number' && Number.isFinite(raw.endHour)
      ? Math.max(0, Math.min(23, Math.floor(raw.endHour)))
      : DEFAULT_PERIODIC_REMINDER_SETTINGS.endHour;
  const endHour = Math.max(startHour, rawEnd);
  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : DEFAULT_PERIODIC_REMINDER_SETTINGS.enabled,
    intervalHours:
      interval === 1 || interval === 2 || interval === 3 || interval === 4
        ? interval
        : DEFAULT_PERIODIC_REMINDER_SETTINGS.intervalHours,
    startHour,
    endHour,
    filter: raw?.filter === 'all' ? 'all' : 'important',
  };
}
