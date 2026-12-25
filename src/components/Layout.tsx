import { ReactNode, useEffect, useState } from 'react';
import {
  CalendarDays,
  Cloud,
  CloudOff,
  Columns3,
  Compass,
  ListChecks,
  Moon,
  Mountain,
  Search,
  Settings2,
  Sun,
  Target,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { AppData, ColorMode, NavSection, SyncStatus, ViewMode } from '../types';
import { useScopeLabels } from './ScopeBadge';

const SIDEBAR_STORAGE_KEY = 'aiskumo-metai-2027:sidebar-collapsed';
const DEMO_BANNER_DISMISSED_KEY = 'aiskumo-metai-2027:demo-banner-dismissed';

// Vartotojo nurodyta logiška tvarka: Šiandiena -> Savaitės planas -> Mėnesio vaizdai -> Metų kalnas ir 365 d. -> Savęs atradimas -> Mūsų sąrašai
export const NAV_ITEMS: {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof Target;
}[] = [
  { id: 'siandiena', label: 'Šiandiena', shortLabel: 'Šiandien', icon: Target },
  { id: 'savaite', label: 'Savaitės planas', shortLabel: 'Savaitė', icon: Columns3 },
  { id: 'menesiai', label: 'Mėnesio vaizdai', shortLabel: 'Mėnesiai', icon: CalendarDays },
  { id: 'metai', label: 'Metų kalnas ir 365 d.', shortLabel: 'Metai', icon: Mountain },
  { id: 'atradimas', label: 'Savęs atradimas', shortLabel: 'Atradimas', icon: Compass },
  { id: 'sarasai', label: 'Mūsų sąrašai', shortLabel: 'Sąrašai', icon: ListChecks },
];

interface LayoutProps {
  activeSection: NavSection;
  onSelectSection: (s: NavSection) => void;
  data: AppData;
  navCounts?: Partial<Record<NavSection, number>>;
  colorMode: ColorMode;
  onChangeColorMode: (m: ColorMode) => void;
  viewMode: ViewMode;
  onSelectViewMode: (m: ViewMode) => void;
  syncStatus: SyncStatus;
  roomCode: string;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onClearDemoData: () => void;
  children: ReactNode;
}

export function Layout({
  activeSection,
  onSelectSection,
  data,
  navCounts,
  colorMode,
  onChangeColorMode,
  viewMode,
  onSelectViewMode,
  syncStatus,
  roomCode,
  onOpenSearch,
  onOpenSettings,
  onClearDemoData,
  children,
}: LayoutProps) {
  const [confirmQuickClear, setConfirmQuickClear] = useState(false);
  const [demoBannerDismissed, setDemoBannerDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DEMO_BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarCollapsed ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (!confirmQuickClear) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setConfirmQuickClear(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmQuickClear]);

  const scopeLabels = useScopeLabels();
  const toggleSidebar = () => setSidebarCollapsed((c) => !c);

  const isDarkTheme = colorMode === 'dark';
  const toggleDayNight = () => onChangeColorMode(isDarkTheme ? 'light' : 'dark');

  // Subtilus pelės šviesos atspindys tik kompiuteryje su pele (niekada nestabdo slinkimo telefonuose)
  const handleMainPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const card = (e.target as HTMLElement).closest('.card') as HTMLElement | null;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      {/* Šoninė navigacija (kompiuteriui) – sutraukiama per kalnelį, fiksuoto dydžio ikonos, apačioje Nakties/Dienos režimas + Nustatymai */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh border-r px-[14px] py-5 justify-between overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          sidebarCollapsed ? 'lg:w-[77px]' : 'lg:w-72'
        }`}
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
      >
        <div className="space-y-6 overflow-y-auto overflow-x-hidden px-1 py-1">
          {/* Logotipas – paspaudus kalnelį sklandžiai sutraukia arba išskleidžia meniu */}
          <div className="flex items-center h-10">
            <button
              type="button"
              onClick={toggleSidebar}
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-[var(--border-strong)] hover:border-[var(--accent)] cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-[0_0_16px_-4px_var(--accent-glow)] active:scale-95"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)',
              }}
              title={sidebarCollapsed ? 'Išskleisti meniu' : 'Sutraukti meniu'}
              aria-label={sidebarCollapsed ? 'Išskleisti šoninį meniu' : 'Sutraukti šoninį meniu'}
            >
              <Mountain className="w-[18px] h-[18px] shrink-0" />
            </button>

            <button
              type="button"
              onClick={toggleSidebar}
              className={`text-left overflow-hidden whitespace-nowrap cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sidebarCollapsed ? 'ml-0 max-w-0 opacity-0 pointer-events-none' : 'ml-3 max-w-[196px] opacity-100'
              }`}
              tabIndex={sidebarCollapsed ? -1 : 0}
              title="Sutraukti meniu"
            >
              <h1 className="font-sans text-[20px] font-extrabold tracking-[-0.02em] leading-none flex items-baseline gap-0.5">
                Aiškumo Metai
                <span
                  className="w-1.5 h-1.5 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: 'var(--accent)', boxShadow: '0 0 8px var(--accent)' }}
                />
              </h1>
              <p className="text-[11px] tracking-[0.2em] uppercase mt-1 leading-normal" style={{ color: 'var(--text-subtle)' }}>
                2027 · NAUJA PRADŽIA
              </p>
            </button>
          </div>

          {/* Pagrindinis režimo perjungiklis „Aš“ (geltona) / „Mūsų“ (šviesiai vyšninė) */}
          <div className="h-10">
            {sidebarCollapsed ? (
              <button
                type="button"
                onClick={() => onSelectViewMode(viewMode === 'as' ? 'musu' : 'as')}
                className="w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-all duration-200"
                style={{
                  backgroundColor: viewMode === 'as' ? 'var(--accent-soft)' : 'var(--shared-soft)',
                  borderColor: viewMode === 'as' ? 'var(--accent)' : 'var(--shared)',
                  color: viewMode === 'as' ? 'var(--accent)' : 'var(--shared)',
                }}
                title={
                  viewMode === 'as'
                    ? `Rodinys: ${scopeLabels.as} (tik mano) · Spustelėkite perjungti į ${scopeLabels.bendras}`
                    : `Rodinys: ${scopeLabels.bendras} (mano + bendri) · Spustelėkite perjungti į ${scopeLabels.as}`
                }
                aria-label="Perjungti tarp Aš ir Mūsų"
              >
                {viewMode === 'as' ? <User className="w-[18px] h-[18px] shrink-0" /> : <Users className="w-[18px] h-[18px] shrink-0" />}
              </button>
            ) : (
              <div
                className="h-10 p-1 rounded-2xl border grid grid-cols-2 gap-1"
                style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
              >
                <button
                  type="button"
                  onClick={() => onSelectViewMode('as')}
                  className="flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs font-semibold transition-[background-color,box-shadow] duration-150 cursor-pointer truncate"
                  style={{
                    backgroundColor: viewMode === 'as' ? 'var(--accent)' : 'transparent',
                    color: viewMode === 'as' ? 'var(--accent-contrast)' : 'var(--text-muted)',
                    boxShadow: viewMode === 'as' ? '0 0 14px -4px var(--accent-glow)' : 'none',
                  }}
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{scopeLabels.as}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectViewMode('musu')}
                  className="flex items-center justify-center gap-1.5 px-2 rounded-xl text-xs font-semibold transition-[background-color,box-shadow] duration-150 cursor-pointer truncate"
                  style={{
                    backgroundColor: viewMode === 'musu' ? 'var(--shared)' : 'transparent',
                    color: viewMode === 'musu' ? 'var(--shared-contrast)' : 'var(--text-muted)',
                    boxShadow: viewMode === 'musu' ? '0 0 14px -4px var(--shared-glow)' : 'none',
                  }}
                >
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{scopeLabels.bendras}</span>
                </button>
              </div>
            )}
          </div>

          {/* 6 skiltys: fiksuoto dydžio ikonos toje pačioje vertikalioje ašyje + gyvi neatliktų užduočių skaičiukai */}
          <nav className="space-y-1.5" aria-label="Pagrindinė navigacija">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              const badgeCount = navCounts?.[item.id] ?? 0;
              const badgeText = badgeCount > 99 ? '99+' : String(badgeCount);
              const badgeBg = viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)';
              const badgeFg = viewMode === 'musu' ? 'var(--shared-contrast)' : 'var(--accent-contrast)';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  title={badgeCount > 0 ? `${item.label} (${badgeCount})` : item.label}
                  className="w-full h-10 flex items-center rounded-xl text-sm font-medium transition-colors duration-200 cursor-pointer text-left relative overflow-hidden"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--text-muted)',
                    border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
                  }}
                >
                  {active && (
                    <span
                      className="w-1 h-4 rounded-full absolute left-0.5"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                  <span className="w-[38px] h-full flex items-center justify-center shrink-0 relative">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    {sidebarCollapsed && badgeCount > 0 && (
                      <span
                        className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9.5px] font-extrabold tabular-nums flex items-center justify-center leading-none shadow-sm"
                        style={{ backgroundColor: badgeBg, color: badgeFg }}
                      >
                        {badgeText}
                      </span>
                    )}
                  </span>
                  <span
                    className={`flex-1 flex items-center justify-between gap-2 whitespace-nowrap overflow-hidden py-0.5 leading-snug transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      sidebarCollapsed ? 'max-w-0 opacity-0 pr-0' : 'max-w-[205px] opacity-100 pr-2.5'
                    }`}
                  >
                    <span className="truncate font-semibold">{item.label}</span>
                    {badgeCount > 0 && (
                      <span
                        className="min-w-[21px] h-[21px] px-1.5 rounded-full text-[11px] font-extrabold tabular-nums inline-flex items-center justify-center shrink-0 leading-none shadow-sm"
                        style={{ backgroundColor: badgeBg, color: badgeFg }}
                        aria-label={`${badgeCount} neatlikta`}
                      >
                        {badgeText}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Apatinė šoninės juostos dalis (kaip paveikslėlyje): Nakties/Dienos režimas + Nustatymai + Sinchronizacijos būsena */}
        <div className="pt-4 border-t space-y-1.5 px-1 pb-1" style={{ borderColor: 'var(--border)' }}>
          {/* Greita paieška (Cmd+K / Ctrl+K) */}
          <button
            type="button"
            onClick={onOpenSearch}
            title="Greita paieška per visus metus (⌘K)"
            className="w-full h-10 flex items-center rounded-xl text-xs font-medium transition-colors cursor-pointer hover:bg-[var(--surface-hover)] overflow-hidden"
            style={{ color: 'var(--text-muted)', border: '1px solid transparent' }}
          >
            <span className="w-[38px] h-full flex items-center justify-center shrink-0">
              <Search className="w-[18px] h-[18px] shrink-0" />
            </span>
            <span
              className={`flex-1 flex items-center justify-between gap-2 whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sidebarCollapsed ? 'max-w-0 opacity-0 pr-0' : 'max-w-[196px] opacity-100 pr-2'
              }`}
            >
              <span>Paieška</span>
              <kbd
                className="px-1.5 py-0.5 rounded-md border text-[10px] font-semibold"
                style={{ borderColor: 'var(--border)', color: 'var(--text-subtle)' }}
              >
                ⌘K
              </kbd>
            </span>
          </button>

          {/* Nakties / Dienos režimo jungiklis */}
          <button
            type="button"
            onClick={toggleDayNight}
            title={isDarkTheme ? 'Perjungti į dienos režimą (šviesi tema)' : 'Perjungti į nakties režimą (tamsi tema)'}
            className="w-full h-10 flex items-center rounded-xl text-xs font-medium transition-colors cursor-pointer hover:bg-[var(--surface-hover)] overflow-hidden"
            style={{ color: 'var(--text)', border: '1px solid transparent' }}
          >
            <span className="w-[38px] h-full flex items-center justify-center shrink-0">
              {isDarkTheme ? (
                <Moon className="w-[18px] h-[18px] shrink-0" style={{ color: 'var(--accent)' }} />
              ) : (
                <Sun className="w-[18px] h-[18px] shrink-0" style={{ color: 'var(--accent)' }} />
              )}
            </span>
            <span
              className={`flex-1 flex items-center justify-between gap-2 whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sidebarCollapsed ? 'max-w-0 opacity-0 pr-0' : 'max-w-[196px] opacity-100 pr-2'
              }`}
            >
              <span>{isDarkTheme ? 'Nakties režimas' : 'Dienos režimas'}</span>
              <span
                className="w-9 h-5 rounded-full p-0.5 inline-flex items-center transition-colors shrink-0"
                style={{
                  backgroundColor: isDarkTheme ? 'var(--accent)' : 'var(--border-strong)',
                  justifyContent: isDarkTheme ? 'flex-end' : 'flex-start',
                }}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow-sm block" />
              </span>
            </span>
          </button>

          {/* Nustatymai */}
          <button
            type="button"
            onClick={onOpenSettings}
            title="Nustatymai"
            className="w-full h-10 flex items-center rounded-xl text-xs font-medium transition-colors cursor-pointer hover:bg-[var(--surface-hover)] overflow-hidden"
            style={{ color: 'var(--text-muted)', border: '1px solid transparent' }}
          >
            <span className="w-[38px] h-full flex items-center justify-center shrink-0">
              <Settings2 className="w-[18px] h-[18px] shrink-0" />
            </span>
            <span
              className={`whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sidebarCollapsed ? 'max-w-0 opacity-0 pr-0' : 'max-w-[196px] opacity-100 pr-2'
              }`}
            >
              Nustatymai
            </span>
          </button>

          {/* Vietinio / debesų režimo būsena su aiškiu paaiškinimu */}
          <button
            type="button"
            onClick={onOpenSettings}
            title={
              syncStatus === 'synced'
                ? `Sinchronizuojama debesyje (kambarys ${roomCode})`
                : syncStatus === 'auth_required'
                  ? 'Prisijunkite su „Google“ Nustatymuose, kad suaktyvintumėte sinchronizaciją'
                  : 'Vietinis režimas: duomenys saugomi tik šiame įrenginyje. Prijunkite kambario kodą Nustatymuose, kad sinchronizuotųsi abiem.'
            }
            className="w-full h-10 flex items-center rounded-xl text-xs font-medium transition-colors cursor-pointer hover:bg-[var(--surface-hover)] overflow-hidden"
            style={{ color: 'var(--text-subtle)', border: '1px solid transparent' }}
          >
            <span className="w-[38px] h-full flex items-center justify-center shrink-0">
              {syncStatus === 'synced' ? (
                <Cloud className="w-[18px] h-[18px] shrink-0" style={{ color: 'var(--rest)' }} />
              ) : (
                <CloudOff
                  className="w-[18px] h-[18px] shrink-0"
                  style={syncStatus === 'auth_required' ? { color: 'var(--accent)' } : undefined}
                />
              )}
            </span>
            <span
              className={`flex-1 flex items-center justify-between gap-2 whitespace-nowrap overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sidebarCollapsed ? 'max-w-0 opacity-0 pr-0' : 'max-w-[196px] opacity-100 pr-2'
              }`}
            >
              <span className="truncate">
                {syncStatus === 'synced'
                  ? `Sinchronizuota · ${roomCode}`
                  : syncStatus === 'auth_required'
                    ? 'Prisijungti su Google'
                    : 'Vietinis režimas'}
              </span>
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    syncStatus === 'synced'
                      ? 'var(--rest)'
                      : syncStatus === 'auth_required'
                        ? 'var(--accent)'
                        : 'var(--text-subtle)',
                }}
              />
            </span>
          </button>
        </div>
      </aside>

      {/* Pagrindinė turinio dalis */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobilioji viršutinė juosta (su iPhone Dynamic Island safe-area ir aiškiais nykščio dydžio mygtukais) */}
        <header
          className="lg:hidden sticky top-0 z-30 border-b px-3 pt-safe pb-2.5 flex items-center justify-between gap-2"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg) 97%, var(--surface))',
            borderColor: 'var(--border)',
            transform: 'translateZ(0)',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--accent)',
              }}
            >
              <Mountain className="w-4 h-4" />
            </div>
            <div
              className="inline-flex rounded-xl p-0.5 border h-9 items-center"
              style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => onSelectViewMode('as')}
                className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-semibold cursor-pointer transition-[background-color] duration-150 active:scale-95"
                style={{
                  backgroundColor: viewMode === 'as' ? 'var(--accent)' : 'transparent',
                  color: viewMode === 'as' ? 'var(--accent-contrast)' : 'var(--text-muted)',
                }}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[64px] truncate">{scopeLabels.as}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectViewMode('musu')}
                className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-semibold cursor-pointer transition-[background-color] duration-150 active:scale-95"
                style={{
                  backgroundColor: viewMode === 'musu' ? 'var(--shared)' : 'transparent',
                  color: viewMode === 'musu' ? 'var(--shared-contrast)' : 'var(--text-muted)',
                }}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[64px] truncate">{scopeLabels.bendras}</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSearch}
              className="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer active:scale-95"
              style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              aria-label="Paieška"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleDayNight}
              className="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer active:scale-95"
              style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--accent)' }}
              aria-label={isDarkTheme ? 'Dienos režimas' : 'Nakties režimas'}
            >
              {isDarkTheme ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="relative w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer active:scale-95"
              style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              aria-label="Nustatymai"
            >
              <Settings2 className="w-4 h-4" />
              <span
                className="w-2 h-2 rounded-full absolute top-1.5 right-1.5"
                style={{
                  backgroundColor:
                    syncStatus === 'synced'
                      ? 'var(--rest)'
                      : syncStatus === 'auth_required'
                        ? 'var(--accent)'
                        : 'var(--text-subtle)',
                }}
                title={
                  syncStatus === 'synced'
                    ? `Sinchronizuota · ${roomCode}`
                    : syncStatus === 'auth_required'
                      ? 'Prisijunkite su „Google“ Nustatymuose'
                      : 'Vietinis režimas'
                }
              />
            </button>
          </div>
        </header>

        {/* Subtili pavyzdinių duomenų juosta (galima lengvai uždaryti su ×) */}
        {data.isDemoData && !demoBannerDismissed && (
          <div
            className="px-4 sm:px-6 lg:px-8 py-1.5 border-b flex items-center justify-between gap-2 text-xs"
            style={{ backgroundColor: 'color-mix(in srgb, var(--accent-soft) 65%, var(--bg-elevated))', borderColor: 'var(--border)' }}
          >
            <span style={{ color: 'var(--text-muted)' }}>
              Rodomi <strong style={{ color: 'var(--text)' }}>2027 m. pavyzdiniai duomenys</strong>
            </span>
            {!confirmQuickClear ? (
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmQuickClear(true)}
                  className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Išvalyti
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoBannerDismissed(true);
                    try {
                      localStorage.setItem(DEMO_BANNER_DISMISSED_KEY, '1');
                    } catch {
                      // ignore
                    }
                  }}
                  className="p-0.5 rounded-md opacity-70 hover:opacity-100 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                  aria-label="Paslėpti juostą"
                  title="Paslėpti šią juostą (išvalyti visada galėsite Nustatymuose)"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearDemoData();
                    setConfirmQuickClear(false);
                  }}
                  className="font-semibold px-2 py-0.5 rounded-full cursor-pointer"
                  style={{ backgroundColor: 'var(--danger)', color: 'var(--accent-contrast)' }}
                >
                  Patvirtinti
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmQuickClear(false)}
                  className="cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Atšaukti
                </button>
              </div>
            )}
          </div>
        )}

        <main
          onPointerMove={handleMainPointerMove}
          className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-12 transition-[max-width] duration-300 ${
            sidebarCollapsed ? 'max-w-[1520px]' : 'max-w-[1400px]'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Apatinė navigacija (telefonui – GPU sluoksnis, didelės nykščio lietimo zonos ir iPhone safe-area) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t px-1.5 pt-1.5 pb-safe"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg) 97%, var(--surface))',
          borderColor: 'var(--border)',
          transform: 'translateZ(0)',
        }}
        aria-label="Apatinė navigacija"
      >
        <div className="grid grid-cols-6 gap-0.5 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const badgeCount = navCounts?.[item.id] ?? 0;
            const badgeText = badgeCount > 99 ? '99+' : String(badgeCount);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className="flex flex-col items-center justify-center gap-1 min-h-[52px] py-1.5 rounded-xl transition-transform duration-150 active:scale-95 cursor-pointer"
                style={{
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                  {badgeCount > 0 && (
                    <span
                      className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9.5px] font-extrabold tabular-nums flex items-center justify-center leading-none shadow-sm"
                      style={{
                        backgroundColor: viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)',
                        color: viewMode === 'musu' ? 'var(--shared-contrast)' : 'var(--accent-contrast)',
                      }}
                    >
                      {badgeText}
                    </span>
                  )}
                </span>
                <span className="text-[10.5px] font-semibold leading-tight truncate max-w-full px-0.5">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
