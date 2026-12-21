import { useEffect, useState } from 'react';
import { NavSection, ViewMode } from './types';
import { getDefault2027Today, getWeekKeyForDate, parseDateKey } from './lib/dates2027';
import { getScopeLabels } from './lib/storage';
import { useAppState } from './hooks/useAppState';
import { Layout } from './components/Layout';
import { ScopeLabelsProvider } from './components/ScopeBadge';
import { SyncSettingsModal } from './components/SyncSettingsModal';
import { TodaySection } from './sections/TodaySection';
import { MountainSection } from './sections/MountainSection';
import { MonthsSection } from './sections/MonthsSection';
import { WeekSection } from './sections/WeekSection';
import { DiscoverySection } from './sections/DiscoverySection';
import { ListsSection } from './sections/ListsSection';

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
  } = useAppState();

  const [activeSection, setActiveSection] = useState<NavSection>('siandiena');
  const [selectedDate, setSelectedDate] = useState<string>(defaultToday);
  const [selectedMonth, setSelectedMonth] = useState<number>(parseDateKey(defaultToday).month);
  const [selectedWeekKey, setSelectedWeekKey] = useState<string>(getWeekKeyForDate(defaultToday));
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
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

  const handleOpenDateInToday = (dateKey: string) => {
    setSelectedDate(dateKey);
    setActiveSection('siandiena');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scopeLabels = getScopeLabels(data);

  return (
    <ScopeLabelsProvider value={scopeLabels}>
      <Layout
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        data={data}
        colorMode={colorMode}
        onChangeColorMode={setColorMode}
        viewMode={viewMode}
        onSelectViewMode={setViewMode}
        syncStatus={syncStatus}
        roomCode={roomCode}
        onOpenSettings={() => setSettingsOpen(true)}
        onClearDemoData={clearDemoData}
      >
        <div key={activeSection} className="animate-section-enter">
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
            />
          )}
          {activeSection === 'menesiai' && (
            <MonthsSection
              data={data}
              role={role}
              viewMode={viewMode}
              onChangeViewMode={setViewMode}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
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
        </div>
      </Layout>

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
      />
    </ScopeLabelsProvider>
  );
}

export default App;
