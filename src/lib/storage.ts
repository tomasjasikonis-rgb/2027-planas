import { AppData, PersonRole, SyncConfig, ThemeId, VisibilityScope } from '../types';
import { createDemoAppData, createEmptyAppData, DEFAULT_CUSTOM_QUOTES, DEFAULT_HABITS } from './demoData';

export const DEFAULT_SCOPE_LABELS: Record<VisibilityScope, string> = {
  as: 'Aš',
  bendras: 'Mūsų',
};

const DATA_KEY = 'aiskumo_metai_2027_data_v1';
const THEME_KEY = 'aiskumo_metai_2027_theme_v1';
const SYNC_KEY = 'aiskumo_metai_2027_sync_v1';

export const THEMES: {
  id: ThemeId;
  name: string;
  description: string;
  themeColor: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'gili-naktis',
    name: 'Gili naktis',
    description: 'Tamsi naktinė mėlyna ir šiltas auksas',
    themeColor: '#131d2c',
    swatches: ['#131d2c', '#1b2534', '#dfc664'],
  },
  {
    id: 'tamsiai-rausva',
    name: 'Tamsiai rausva',
    description: 'Slyvų aksomas ir rožinis auksas',
    themeColor: '#10090e',
    swatches: ['#10090e', '#241720', '#ebaaae'],
  },
  {
    id: 'sviesi-minimal',
    name: 'Šviesi minimal',
    description: 'Švarus popierius ir subtilus žalvaris',
    themeColor: '#f6f4ef',
    swatches: ['#f6f4ef', '#ffffff', '#9a7122'],
  },
  {
    id: 'pasteline',
    name: 'Pastelinė',
    description: 'Levandų rūkas, šalavijas ir persikas',
    themeColor: '#f3eff7',
    swatches: ['#f3eff7', '#ffffff', '#74529e'],
  },
];

export function loadTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_KEY) as ThemeId | null;
    if (raw && THEMES.some((t) => t.id === raw)) return raw;
  } catch {
    // ignore
  }
  return 'gili-naktis';
}

export function saveTheme(theme: ThemeId): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  const found = THEMES.find((t) => t.id === theme);
  if (meta && found) meta.setAttribute('content', found.themeColor);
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
          customQuotes: Array.isArray(parsed.customQuotes)
            ? parsed.customQuotes
            : parsed.isDemoData
              ? DEFAULT_CUSTOM_QUOTES.map((q) => ({ ...q }))
              : [],
          partnerCheersSent: parsed.partnerCheersSent ?? {},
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
