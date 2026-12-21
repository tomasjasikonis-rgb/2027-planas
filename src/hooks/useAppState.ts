import { useCallback, useEffect, useRef, useState } from 'react';
import { AppData, ColorMode, PersonRole, SyncConfig, SyncStatus, ThemeId } from '../types';
import { createDemoAppData, createEmptyAppData } from '../lib/demoData';
import {
  isFirebaseConfigured,
  isValidRoomCode,
  normalizeRoomCode,
  pushRoomData,
  subscribeToRoom,
} from '../lib/firebase';
import {
  applyThemeAndMode,
  loadAppData,
  loadColorMode,
  loadSyncConfig,
  loadTheme,
  saveAppData,
  saveSyncConfig,
} from '../lib/storage';

export function useAppState() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [theme, setThemeState] = useState<ThemeId>(() => loadTheme());
  const [colorMode, setColorModeState] = useState<ColorMode>(() => loadColorMode());
  const [syncConfig, setSyncConfigState] = useState<SyncConfig>(() => loadSyncConfig());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    isFirebaseConfigured() && isValidRoomCode(normalizeRoomCode(loadSyncConfig().roomCode))
      ? 'connecting'
      : 'local'
  );
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const firebaseAvailable = isFirebaseConfigured();
  const skipNextPushRef = useRef(false);
  const pushTimerRef = useRef<number | null>(null);
  const latestDataRef = useRef<AppData>(data);

  latestDataRef.current = data;

  useEffect(() => {
    applyThemeAndMode(theme, colorMode);
  }, [theme, colorMode]);

  const setTheme = useCallback((next: ThemeId) => setThemeState(next), []);
  const setColorMode = useCallback((next: ColorMode) => setColorModeState(next), []);

  const setRole = useCallback((role: PersonRole) => {
    setSyncConfigState((prev) => {
      const next = { ...prev, role };
      saveSyncConfig(next);
      return next;
    });
  }, []);

  const setRoomCode = useCallback(
    (rawCode: string) => {
      const normalized = normalizeRoomCode(rawCode);
      setSyncConfigState((prev) => {
        const next = { ...prev, roomCode: normalized };
        saveSyncConfig(next);
        return next;
      });
      if (!normalized || !firebaseAvailable) {
        setSyncStatus('local');
        setSyncMessage('');
      } else if (!isValidRoomCode(normalized)) {
        setSyncStatus('local');
        setSyncMessage('Kambario kodas turi turėti bent 6 lotyniškus simbolius arba skaitmenis.');
      } else {
        setSyncStatus('connecting');
        setSyncMessage('Jungiamasi prie kambario...');
      }
    },
    [firebaseAvailable]
  );

  const updateData = useCallback((updater: (prev: AppData) => AppData) => {
    setData((prev) => {
      const next: AppData = { ...updater(prev), updatedAt: new Date().toISOString() };
      saveAppData(next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }
    const code = normalizeRoomCode(syncConfig.roomCode);
    if (!firebaseAvailable || !isValidRoomCode(code)) return;

    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(async () => {
      const result = await pushRoomData(code, latestDataRef.current, syncConfig.role);
      if (result.ok) {
        setSyncStatus('synced');
        setSyncMessage('');
        setLastSyncedAt(new Date().toISOString());
      } else {
        setSyncStatus('error');
        setSyncMessage(result.error ?? 'Sinchronizacijos klaida.');
      }
    }, 650);

    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [data, firebaseAvailable, syncConfig.roomCode, syncConfig.role]);

  useEffect(() => {
    const code = normalizeRoomCode(syncConfig.roomCode);
    if (!firebaseAvailable || !isValidRoomCode(code)) {
      setSyncStatus('local');
      return;
    }

    setSyncStatus('connecting');
    const unsub = subscribeToRoom(
      code,
      (remoteData) => {
        if (
          !latestDataRef.current.updatedAt ||
          remoteData.updatedAt > latestDataRef.current.updatedAt
        ) {
          skipNextPushRef.current = true;
          saveAppData(remoteData);
          setData(remoteData);
        }
        setLastSyncedAt(new Date().toISOString());
      },
      (status, message) => {
        setSyncStatus(status);
        setSyncMessage(message ?? '');
        if (status === 'synced') setLastSyncedAt(new Date().toISOString());
      }
    );
    return () => {
      unsub?.();
    };
  }, [firebaseAvailable, syncConfig.roomCode]);

  const forceSyncNow = useCallback(async () => {
    const code = normalizeRoomCode(syncConfig.roomCode);
    if (!firebaseAvailable || !isValidRoomCode(code)) return;
    setSyncStatus('connecting');
    const result = await pushRoomData(code, latestDataRef.current, syncConfig.role);
    if (result.ok) {
      setSyncStatus('synced');
      setSyncMessage('Duomenys sėkmingai sinchronizuoti.');
      setLastSyncedAt(new Date().toISOString());
    } else {
      setSyncStatus('error');
      setSyncMessage(result.error ?? 'Nepavyko sinchronizuoti.');
    }
  }, [firebaseAvailable, syncConfig.roomCode, syncConfig.role]);

  const clearDemoData = useCallback(() => {
    const clean = createEmptyAppData();
    saveAppData(clean);
    setData(clean);
  }, []);

  const restoreDemoData = useCallback(() => {
    const demo = createDemoAppData();
    saveAppData(demo);
    setData(demo);
  }, []);

  return {
    data,
    updateData,
    theme,
    setTheme,
    colorMode,
    setColorMode,
    role: syncConfig.role,
    setRole,
    roomCode: syncConfig.roomCode,
    setRoomCode,
    firebaseAvailable,
    syncStatus,
    syncMessage,
    lastSyncedAt,
    forceSyncNow,
    clearDemoData,
    restoreDemoData,
  };
}
