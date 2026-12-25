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
  const [syncConfig, setSyncConfigState] = useState<SyncConfig>(() => {
    const base = loadSyncConfig();
    try {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = normalizeRoomCode(params.get('kambarys') ?? params.get('room') ?? '');
      const rawRole = (params.get('role') ?? params.get('vaidmuo') ?? '').trim().toLowerCase();
      const urlRole: PersonRole | null =
        rawRole === 'as' || rawRole === 'partneris' ? rawRole : null;
      const hasRoom = isValidRoomCode(fromUrl);
      if (hasRoom || urlRole) {
        const merged: SyncConfig = {
          ...base,
          roomCode: hasRoom ? fromUrl : base.roomCode,
          role: urlRole ?? base.role,
        };
        saveSyncConfig(merged);
        params.delete('kambarys');
        params.delete('room');
        params.delete('role');
        params.delete('vaidmuo');
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
        return merged;
      }
    } catch {
      // ignore URL errors
    }
    return base;
  });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    isFirebaseConfigured() && isValidRoomCode(normalizeRoomCode(loadSyncConfig().roomCode))
      ? 'connecting'
      : 'local'
  );
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [localDirtyTick, setLocalDirtyTick] = useState<number>(0);

  const firebaseAvailable = isFirebaseConfigured();
  const awaitingInitialRoomSyncRef = useRef<boolean>(false);
  const pushTimerRef = useRef<number | null>(null);
  const latestDataRef = useRef<AppData>(data);
  const latestRoleRef = useRef<PersonRole>(syncConfig.role);

  latestDataRef.current = data;
  latestRoleRef.current = syncConfig.role;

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
    setLocalDirtyTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (localDirtyTick === 0) return;
    const code = normalizeRoomCode(syncConfig.roomCode);
    if (!firebaseAvailable || !isValidRoomCode(code)) return;

    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(async () => {
      const result = await pushRoomData(code, latestDataRef.current, latestRoleRef.current);
      if (result.ok) {
        setSyncStatus('synced');
        setSyncMessage('');
        setLastSyncedAt(new Date().toISOString());
      } else {
        setSyncStatus('error');
        setSyncMessage(result.error ?? 'Sinchronizacijos klaida.');
      }
    }, 450);

    return () => {
      if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    };
  }, [localDirtyTick, firebaseAvailable, syncConfig.roomCode]);

  useEffect(() => {
    const code = normalizeRoomCode(syncConfig.roomCode);
    if (!firebaseAvailable || !isValidRoomCode(code)) {
      setSyncStatus('local');
      return;
    }

    setSyncStatus('connecting');
    awaitingInitialRoomSyncRef.current = true;
    const unsub = subscribeToRoom(
      code,
      (remoteData) => {
        const isInitialPull = awaitingInitialRoomSyncRef.current;
        awaitingInitialRoomSyncRef.current = false;
        const shouldAdopt =
          isInitialPull ||
          !latestDataRef.current.updatedAt ||
          (remoteData.updatedAt && remoteData.updatedAt > latestDataRef.current.updatedAt);

        if (shouldAdopt) {
          saveAppData(remoteData);
          setData(remoteData);
        }
        setLastSyncedAt(new Date().toISOString());
      },
      (status, message) => {
        setSyncStatus(status);
        setSyncMessage(message ?? '');
        if (status === 'synced') setLastSyncedAt(new Date().toISOString());
      },
      () => {
        // Kambarys debesyje dar nesukurtas – inicijuojame jį dabartiniais duomenimis
        awaitingInitialRoomSyncRef.current = false;
        void pushRoomData(code, latestDataRef.current, latestRoleRef.current).then((res) => {
          if (res.ok) {
            setSyncStatus('synced');
            setSyncMessage('');
            setLastSyncedAt(new Date().toISOString());
          } else {
            setSyncStatus('error');
            setSyncMessage(res.error ?? 'Nepavyko sukurti kambario debesyje.');
          }
        });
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
    setLocalDirtyTick((t) => t + 1);
  }, []);

  const restoreDemoData = useCallback(() => {
    const demo = createDemoAppData();
    saveAppData(demo);
    setData(demo);
    setLocalDirtyTick((t) => t + 1);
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
