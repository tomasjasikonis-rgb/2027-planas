import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Mic } from 'lucide-react';
import { NavSection, PeriodicReminderSettings, PersonRole, PushSubscriptionRecord, ViewMode, VisibilityScope } from './types';
import { getDefault2027Today, getWeekKeyForDate, parseDateKey } from './lib/dates2027';
import { removePushEndpoints, upsertPushSubscription } from './lib/pushNotifications';
import { getScopeLabels } from './lib/storage';
import { useAppState } from './hooks/useAppState';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';
import type { SearchJumpTarget } from './components/QuickSearchModal';
import { ScopeLabelsProvider } from './components/ScopeBadge';
import { TodaySection } from './sections/TodaySection';

const MountainSection = lazy(() =>
  import('./sections/MountainSection').then((m) => ({ default: m.MountainSection }))
);
const MonthsSection = lazy(() =>
  import('./sections/MonthsSection').then((m) => ({ default: m.MonthsSection }))
);
const WeekSection = lazy(() =>
  import('./sections/WeekSection').then((m) => ({ default: m.WeekSection }))
);
const DiscoverySection = lazy(() =>
  import('./sections/DiscoverySection').then((m) => ({ default: m.DiscoverySection }))
);
const ListsSection = lazy(() =>
  import('./sections/ListsSection').then((m) => ({ default: m.ListsSection }))
);
const SyncSettingsModal = lazy(() =>
  import('./components/SyncSettingsModal').then((m) => ({ default: m.SyncSettingsModal }))
);
const QuickSearchModal = lazy(() =>
  import('./components/QuickSearchModal').then((m) => ({ default: m.QuickSearchModal }))
);
const VoiceAssistantModal = lazy(() =>
  import('./components/VoiceAssistantModal').then((m) => ({ default: m.VoiceAssistantModal }))
);

function SectionLoadingFallback() {
  return (
    <div
      className="min-h-[40vh] flex items-center justify-center text-sm"
      style={{ color: 'var(--text-muted)' }}
    >
      Kraunama...
    </div>
  );
}

const VIEW_MODE_KEY = 'aiskumo-metai-2027:view-mode';

export function App() {
  const defaultToday = getDefault2027Today();

  const {
    data,
    updateData,
    theme,
    setTheme,
    colorMode,
    setColorMode,
    role,
    setRole,
    roomCode,
    setRoomCode,
    firebaseAvailable,
    syncStatus,
    syncMessage,
    lastSyncedAt,
    forceSyncNow,
    clearDemoData,
    restoreDemoData,
    importAppData,
    localBackupMeta,
    restoreLocalBackup,
  } = useAppState();

  const [activeSection, setActiveSection] = useState<NavSection>('siandiena');
  const [selectedDate, setSelectedDate] = useState<string>(defaultToday);
  const [selectedYear, setSelectedYear] = useState<number>(parseDateKey(defaultToday).year);
  const [selectedMonth, setSelectedMonth] = useState<number>(parseDateKey(defaultToday).month);
  const [selectedWeekKey, setSelectedWeekKey] = useState<string>(getWeekKeyForDate(defaultToday));
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [voiceOpen, setVoiceOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_KEY);
      return saved === 'musu' ? 'musu' : 'as';
    } catch {
      return 'as';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_KEY, viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
    const rafId = window.requestAnimationFrame(() => window.scrollTo(0, 0));
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSettingsOpen(false);
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  const handleOpenDateInToday = (dateKey: string) => {
    setSelectedDate(dateKey);
    setActiveSection('siandiena');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchJump = (target: SearchJumpTarget) => {
    if (target.dateKey) setSelectedDate(target.dateKey);
    if (target.weekKey) setSelectedWeekKey(target.weekKey);
    if (target.month) setSelectedMonth(target.month);
    setActiveSection(target.section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scopeLabels = getScopeLabels(data);

  const navCounts = useMemo<Record<NavSection, number>>(() => {
    const isAllowed = (scope: VisibilityScope, owner: 'as' | 'partneris') =>
      viewMode === 'as' ? scope === 'as' && owner === role : (scope === 'as' && owner === role) || scope === 'bendras';

    const todayTasks = data.days[selectedDate]?.tasks ?? [];
    const siandiena = todayTasks.filter((t) => !t.done && isAllowed(t.scope, t.owner)).length;

    const savaite = data.weeklyItems.filter(
      (item) => item.weekKey === selectedWeekKey && !item.done && isAllowed(item.scope, item.owner)
    ).length;

    const monthFocuses = data.months[selectedMonth]?.focuses ?? [];
    const menesiai = monthFocuses.filter((f) => !f.done && isAllowed(f.scope, f.owner)).length;

    const activeMountain = viewMode === 'musu' ? data.mountain.shared : data.mountain.personalByPerson[role];
    const metai = activeMountain.camps.reduce(
      (sum, camp) => sum + camp.milestones.filter((m) => !m.done).length,
      0
    );

    const sarasai = data.lists.filter(
      (l) => l.category !== 'pastabos' && !l.done && isAllowed(l.scope, l.owner)
    ).length;

    return {
      siandiena,
      savaite,
      menesiai,
      metai,
      atradimas: 0,
      sarasai,
    };
  }, [data, role, viewMode, selectedDate, selectedWeekKey, selectedMonth]);

  const isLegacyFirebaseHost =
    typeof window !== 'undefined' &&
    /(planeris-a8e96\.web\.app|planeris-a8e96\.firebaseapp\.com)$/i.test(window.location.hostname);
  const [legacyBannerDismissed, setLegacyBannerDismissed] = useState(false);

  const primaryVercelUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (roomCode) params.set('kambarys', roomCode);
    if (role) params.set('role', role);
    const qs = params.toString();
    return `https://2027-planas.vercel.app/${qs ? `?${qs}` : ''}`;
  }, [roomCode, role]);

  return (
    <ScopeLabelsProvider value={scopeLabels}>
      <PwaUpdateBanner />
      {isLegacyFirebaseHost && !legacyBannerDismissed && (
        <div
          className="px-3 py-2 text-xs flex flex-wrap items-center justify-center gap-2 border-b"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text)',
          }}
        >
          <span>Naujas pagrindinis adresas: <strong>2027-planas.vercel.app</strong></span>
          <a
            href={primaryVercelUrl}
            className="btn-primary !py-1 !px-2.5 text-xs"
          >
            Pereiti su savo nustatymais
          </a>
          <button
            type="button"
            onClick={() => setLegacyBannerDismissed(true)}
            className="btn-ghost !py-1 !px-2 text-xs"
            aria-label="Slėpti pranešimą"
          >
            ✕
          </button>
        </div>
      )}
      <Layout
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        data={data}
        navCounts={navCounts}
        colorMode={colorMode}
        onChangeColorMode={setColorMode}
        viewMode={viewMode}
        onSelectViewMode={setViewMode}
        syncStatus={syncStatus}
        roomCode={roomCode}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onClearDemoData={clearDemoData}
      >
        <div key={activeSection} className="animate-section-enter">
          <ErrorBoundary compact>
            <Suspense fallback={<SectionLoadingFallback />}>
              {activeSection === 'siandiena' && (
                <TodaySection
                  data={data}
                  role={role}
                  viewMode={viewMode}
                  onChangeViewMode={setViewMode}
                  selectedDate={selectedDate}
                  onChangeDate={setSelectedDate}
                  onUpdateData={updateData}
                />
              )}
              {activeSection === 'savaite' && (
                <WeekSection
                  data={data}
                  role={role}
                  viewMode={viewMode}
                  onChangeViewMode={setViewMode}
                  selectedWeekKey={selectedWeekKey}
                  onChangeWeekKey={setSelectedWeekKey}
                  onUpdateData={updateData}
                  onOpenDateInToday={handleOpenDateInToday}
                />
              )}
              {activeSection === 'menesiai' && (
                <MonthsSection
                  data={data}
                  role={role}
                  viewMode={viewMode}
                  onChangeViewMode={setViewMode}
                  selectedMonth={selectedMonth}
                  selectedYear={selectedYear}
                  onChangeMonth={(m, y) => {
                    setSelectedMonth(m);
                    if (typeof y === 'number') setSelectedYear(y);
                  }}
                  onUpdateData={updateData}
                  onOpenDateInToday={handleOpenDateInToday}
                />
              )}
              {activeSection === 'metai' && (
                <MountainSection
                  data={data}
                  role={role}
                  viewMode={viewMode}
                  onChangeViewMode={setViewMode}
                  onUpdateData={updateData}
                  onOpenDateInToday={handleOpenDateInToday}
                />
              )}
              {activeSection === 'atradimas' && (
                <DiscoverySection
                  data={data}
                  role={role}
                  viewMode={viewMode}
                  onChangeViewMode={setViewMode}
                  referenceDate={selectedDate}
                  onUpdateData={updateData}
                />
              )}
              {activeSection === 'sarasai' && (
                <ListsSection
                  data={data}
                  role={role}
                  viewMode={viewMode}
                  onChangeViewMode={setViewMode}
                  onUpdateData={updateData}
                />
              )}
            </Suspense>
          </ErrorBoundary>
        </div>
      </Layout>

      {settingsOpen && (
        <Suspense fallback={null}>
          <SyncSettingsModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            data={data}
            onUpdateProfileNames={(profileNames) => updateData((prev) => ({ ...prev, profileNames }))}
            onUpdateScopeLabels={(nextLabels) => updateData((prev) => ({ ...prev, scopeLabels: nextLabels }))}
            theme={theme}
            onSelectTheme={setTheme}
            colorMode={colorMode}
            onChangeColorMode={setColorMode}
            role={role}
            onSelectRole={setRole}
            roomCode={roomCode}
            onSaveRoomCode={setRoomCode}
            firebaseAvailable={firebaseAvailable}
            syncStatus={syncStatus}
            syncMessage={syncMessage}
            lastSyncedAt={lastSyncedAt}
            onForceSync={forceSyncNow}
            onClearDemoData={clearDemoData}
            onRestoreDemoData={restoreDemoData}
            onImportData={importAppData}
            localBackupMeta={localBackupMeta}
            onRestoreLocalBackup={restoreLocalBackup}
            onSavePushSubscription={(targetRole: PersonRole, sub: PushSubscriptionRecord) =>
              updateData((prev) => ({
                ...prev,
                pushSubscriptions: upsertPushSubscription(prev.pushSubscriptions, targetRole, sub),
              }))
            }
            onRemovePushEndpoints={(targetRole: PersonRole, endpoints: string[]) =>
              updateData((prev) => ({
                ...prev,
                pushSubscriptions: removePushEndpoints(prev.pushSubscriptions, targetRole, endpoints),
              }))
            }
            onUpdatePeriodicReminder={(targetRole: PersonRole, nextSettings: PeriodicReminderSettings) =>
              updateData((prev) => ({
                ...prev,
                periodicReminderByPerson: {
                  ...(prev.periodicReminderByPerson ?? {}),
                  [targetRole]: nextSettings,
                },
              }))
            }
          />
        </Suspense>
      )}

      {searchOpen && (
        <Suspense fallback={null}>
          <QuickSearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            data={data}
            role={role}
            viewMode={viewMode}
            onJump={handleSearchJump}
          />
        </Suspense>
      )}

      {/* Universalus balso asistento mygtukas (visada pasiekiamas visose skiltyse) */}
      {!voiceOpen && !settingsOpen && !searchOpen && (
        <button
          type="button"
          onClick={() => setVoiceOpen(true)}
          className="fixed right-4 bottom-20 lg:bottom-6 lg:right-6 z-40 w-14 h-14 rounded-full flex items-center justify-center shadow-xl cursor-pointer transition-transform hover:scale-105 active:scale-95 border"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-contrast)',
            borderColor: 'rgba(255, 255, 255, 0.25)',
            boxShadow: '0 12px 28px -8px var(--accent-glow)',
          }}
          aria-label="Atidaryti balso asistentą"
          title="Balso asistentas (užduotys, pirkiniai, citatos, dienoraštis, žinutės...)"
        >
          <Mic className="w-6 h-6" />
        </button>
      )}

      {voiceOpen && (
        <Suspense fallback={null}>
          <VoiceAssistantModal
            open={voiceOpen}
            onClose={() => setVoiceOpen(false)}
            data={data}
            role={role}
            viewMode={viewMode}
            selectedDate={selectedDate}
            onUpdateData={updateData}
          />
        </Suspense>
      )}
    </ScopeLabelsProvider>
  );
}

export default App;
