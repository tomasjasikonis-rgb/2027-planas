import { ReactNode, useEffect, useState } from 'react';
import {
  CalendarDays,
  CalendarRange,
  Cloud,
  CloudOff,
  Compass,
  ListChecks,
  Mountain,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  Sun,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { AppData, NavSection, PersonRole, SyncStatus, ThemeId } from '../types';
import { getRoleDisplayName, THEMES } from '../lib/storage';

const SIDEBAR_STORAGE_KEY = 'aiskumo-metai-2027:sidebar-collapsed';

// Vartotojo nurodyta logiška tvarka: Šiandiena -> Savaitės planas -> Mėnesio vaizdai -> Metų kalnas ir 365 d. -> Savęs atradimas -> Bendri sąrašai
export const NAV_ITEMS: {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof Sun;
}[] = [
  { id: 'siandiena', label: 'Šiandiena', shortLabel: 'Šiandien', icon: Sun },
  { id: 'savaite', label: 'Savaitės planas', shortLabel: 'Savaitė', icon: CalendarRange },
  { id: 'menesiai', label: 'Mėnesio vaizdai', shortLabel: 'Mėnesiai', icon: CalendarDays },
  { id: 'metai', label: 'Metų kalnas ir 365 d.', shortLabel: 'Metai', icon: Mountain },
  { id: 'atradimas', label: 'Savęs atradimas', shortLabel: 'Atradimas', icon: Compass },
  { id: 'sarasai', label: 'Bendri sąrašai', shortLabel: 'Sąrašai', icon: ListChecks },
];

interface LayoutProps {
  activeSection: NavSection;
  onSelectSection: (s: NavSection) => void;
  data: AppData;
  theme: ThemeId;
  onSelectTheme: (t: ThemeId) => void;
  role: PersonRole;
  onSelectRole: (r: PersonRole) => void;
  syncStatus: SyncStatus;
  roomCode: string;
  onOpenSettings: () => void;
  onClearDemoData: () => void;
  children: ReactNode;
}

export function Layout({
  activeSection,
  onSelectSection,
  data,
  theme,
  onSelectTheme,
  role,
  onSelectRole,
  syncStatus,
  roomCode,
  onOpenSettings,
  onClearDemoData,
  children,
}: LayoutProps) {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [confirmQuickClear, setConfirmQuickClear] = useState(false);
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

  const currentThemeMeta = THEMES.find((t) => t.id === theme) ?? THEMES[0];
  const toggleSidebar = () => setSidebarCollapsed((c) => !c);

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      {/* Šoninė navigacija (kompiuteriui) – sutraukiama, be temų bloko apačioje */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh border-r py-5 justify-between transition-[width,padding] duration-300 ease-out ${
          sidebarCollapsed ? 'lg:w-[76px] px-3' : 'lg:w-64 px-4'
        }`}
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
      >
        <div className="space-y-5 overflow-y-auto overflow-x-hidden">
          {/* Logotipas ir sutraukimo mygtukas */}
          <div className={`flex items-center ${sidebarCollapsed ? 'justify-center' : 'justify-between gap-2 px-1'}`}>
            <div className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'justify-center' : ''}`}>
              <button
                type="button"
                onClick={sidebarCollapsed ? toggleSidebar : () => onSelectSection('siandiena')}
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border cursor-pointer transition-transform duration-200 hover:scale-105"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--accent)',
                }}
                title={sidebarCollapsed ? 'Išskleisti meniu' : 'Aiškumo Metai 2027'}
              >
                <Mountain className="w-4.5 h-4.5" />
              </button>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <h1 className="font-serif-display text-[22px] font-semibold leading-none flex items-baseline gap-0.5 truncate">
                    Aiškumo Metai
                    <span
                      className="w-1.5 h-1.5 rounded-full inline-block shrink-0"
                      style={{ backgroundColor: 'var(--accent)', boxShadow: '0 0 8px var(--accent)' }}
                    />
                  </h1>
                  <p className="text-[10.5px] tracking-[0.2em] uppercase mt-1 truncate" style={{ color: 'var(--text-subtle)' }}>
                    2027 · Ramus ritmas
                  </p>
                </div>
              )}
            </div>

            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                className="p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 hover:bg-[var(--surface-hover)]"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                title="Sutraukti meniu (daugiau vietos ekranui)"
                aria-label="Sutraukti šoninį meniu"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Rolės perjungiklis „Aš“ / „Partneris“ */}
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => onSelectRole(role === 'as' ? 'partneris' : 'as')}
              className="w-full h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--accent)',
              }}
              title={`Dabar: ${getRoleDisplayName(data, role)} · Spustelėkite pakeisti`}
              aria-label="Perjungti profilį"
            >
              {role === 'as' ? <User className="w-4 h-4" /> : <Users className="w-4 h-4" />}
            </button>
          ) : (
            <div
              className="p-1 rounded-2xl border grid grid-cols-2 gap-1"
              style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
            >
              {(['as', 'partneris'] as PersonRole[]).map((r) => {
                const active = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onSelectRole(r)}
                    className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer truncate"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'transparent',
                      color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
                    }}
                  >
                    {r === 'as' ? <User className="w-3.5 h-3.5 shrink-0" /> : <Users className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{getRoleDisplayName(data, r)}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* 6 skiltys vartotojo nurodyta tvarka */}
          <nav className="space-y-1" aria-label="Pagrindinė navigacija">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  title={item.label}
                  className={`w-full flex items-center rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer relative ${
                    sidebarCollapsed ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5 text-left'
                  }`}
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                    color: active ? 'var(--accent)' : 'var(--text-muted)',
                    border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
                  }}
                >
                  {active && (
                    <span
                      className="w-1 h-4 rounded-full absolute left-1"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Apatinė šoninės juostos dalis: sutraukimo/išskleidimo + sinchronizacijos mygtukai */}
        <div className="pt-4 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={toggleSidebar}
              className="w-full h-10 flex items-center justify-center rounded-xl border transition-colors cursor-pointer hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: 'var(--surface-soft)',
                borderColor: 'var(--border)',
                color: 'var(--text-muted)',
              }}
              title="Išskleisti meniu"
              aria-label="Išskleisti šoninį meniu"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            title={syncStatus === 'synced' ? `Kambarys: ${roomCode}` : 'Vietinis režimas · Nustatymai'}
            className={`w-full flex items-center rounded-2xl border text-xs font-medium transition-colors cursor-pointer hover:bg-[var(--surface-hover)] ${
              sidebarCollapsed ? 'justify-center h-10' : 'justify-between gap-2 px-3.5 py-2.5'
            }`}
            style={{
              backgroundColor: 'var(--surface-soft)',
              borderColor: 'var(--border)',
              color: 'var(--text)',
            }}
          >
            <span className="flex items-center gap-2 truncate">
              {syncStatus === 'synced' ? (
                <Cloud className="w-4 h-4 shrink-0" style={{ color: 'var(--rest)' }} />
              ) : (
                <CloudOff className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
              )}
              {!sidebarCollapsed && (
                <span className="truncate">
                  {syncStatus === 'synced' ? `Kambarys: ${roomCode}` : 'Vietinis režimas'}
                </span>
              )}
            </span>
            {!sidebarCollapsed && <Settings2 className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />}
          </button>
        </div>
      </aside>

      {/* Pagrindinė turinio dalis */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Viršutinė juosta su Temos palete viršuje dešinėje */}
        <header
          className="sticky top-0 z-30 border-b px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-elevated) 88%, transparent)',
            backdropFilter: 'blur(12px)',
            borderColor: 'var(--border)',
          }}
        >
          <div className="flex items-center gap-2.5 lg:hidden min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--accent)',
              }}
            >
              <Mountain className="w-4 h-4" />
            </div>
            <div className="truncate">
              <p className="font-serif-display text-lg font-semibold leading-none truncate">
                Aiškumo Metai 2027
              </p>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={toggleSidebar}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: 'var(--surface-soft)',
                borderColor: 'var(--border)',
                color: 'var(--text-muted)',
              }}
              title={sidebarCollapsed ? 'Išskleisti meniu' : 'Sutraukti meniu platesniam ekranui'}
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} /> : <PanelLeftClose className="w-3.5 h-3.5" />}
              <span>{sidebarCollapsed ? 'Išskleisti meniu' : 'Platesnis vaizdas'}</span>
            </button>

            {data.isDemoData ? (
              <div
                className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-full border text-xs"
                style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border-strong)' }}
              >
                <span style={{ color: 'var(--text)' }}>
                  Rodomi <strong>2027 m. demonstraciniai duomenys</strong>
                </span>
                {!confirmQuickClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmQuickClear(true)}
                    className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 cursor-pointer"
                    style={{ color: 'var(--accent)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Išvalyti
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearDemoData();
                        setConfirmQuickClear(false);
                      }}
                      className="font-semibold px-2 py-0.5 rounded-full cursor-pointer"
                      style={{ backgroundColor: 'var(--danger)', color: '#1b0909' }}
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
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs" style={{ color: 'var(--text-subtle)' }}>
                Be žingsnių skaičiavimo · Be pranešimų · Be serijų baudų
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSelectRole(role === 'as' ? 'partneris' : 'as')}
              className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-strong)',
                color: 'var(--accent)',
              }}
              title="Perjungti tarp Aš ir Partneris"
            >
              {role === 'as' ? <User className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
              {getRoleDisplayName(data, role)}
            </button>

            {/* Temos paletė viršuje dešinėje */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setThemeMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  backgroundColor: 'var(--surface-soft)',
                  borderColor: 'var(--border)',
                  color: 'var(--text)',
                }}
                aria-label="Pasirinkti temą"
              >
                <Palette className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span className="hidden sm:inline">{currentThemeMeta.name}</span>
              </button>

              {themeMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setThemeMenuOpen(false)} />
                  <div
                    className="absolute right-0 mt-2 w-56 rounded-2xl border p-2 z-50 space-y-1 animate-fade-in"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border-strong)',
                      boxShadow: 'var(--shadow)',
                    }}
                  >
                    {THEMES.map((t) => {
                      const active = t.id === theme;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            onSelectTheme(t.id);
                            setThemeMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer"
                          style={{
                            backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                            color: active ? 'var(--accent)' : 'var(--text)',
                          }}
                        >
                          <span>{t.name}</span>
                          <span className="flex items-center -space-x-1">
                            {t.swatches.map((hex, idx) => (
                              <span
                                key={idx}
                                className="w-3 h-3 rounded-full border border-white/25"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: 'var(--surface-soft)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
              aria-label="Atidaryti nustatymus"
            >
              {syncStatus === 'synced' ? (
                <Cloud className="w-3.5 h-3.5" style={{ color: 'var(--rest)' }} />
              ) : (
                <Settings2 className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
              )}
              <span className="hidden sm:inline">Nustatymai</span>
            </button>
          </div>
        </header>

        {data.isDemoData && (
          <div
            className="lg:hidden px-4 py-2 border-b flex items-center justify-between gap-2 text-xs"
            style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border)' }}
          >
            <span>2027 m. pavyzdiniai duomenys</span>
            {!confirmQuickClear ? (
              <button
                type="button"
                onClick={() => setConfirmQuickClear(true)}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 cursor-pointer shrink-0"
                style={{ color: 'var(--accent)' }}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Išvalyti
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearDemoData();
                    setConfirmQuickClear(false);
                  }}
                  className="font-semibold px-2 py-0.5 rounded-full cursor-pointer"
                  style={{ backgroundColor: 'var(--danger)', color: '#1b0909' }}
                >
                  Išvalyti
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmQuickClear(false)}
                  className="cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Ne
                </button>
              </div>
            )}
          </div>
        )}

        <main
          className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 lg:pb-12 transition-[max-width] duration-300 ${
            sidebarCollapsed ? 'max-w-[1440px]' : 'max-w-[1260px]'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Apatinė navigacija (telefonui) – tokia pati nauja skilties tvarka */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t px-1.5 pt-1.5 pb-safe"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-elevated) 94%, transparent)',
          backdropFilter: 'blur(14px)',
          borderColor: 'var(--border)',
        }}
        aria-label="Apatinė navigacija"
      >
        <div className="grid grid-cols-6 gap-0.5 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className="flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition-colors cursor-pointer"
                style={{
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                  backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                }}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium leading-tight truncate max-w-full px-0.5">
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
