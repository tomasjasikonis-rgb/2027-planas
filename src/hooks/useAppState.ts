import { useCallback, useEffect, useRef, useState } from 'react';
import { AppData, ColorMode, PersonRole, SyncConfig, SyncStatus, ThemeId } from '../types';
import { createDemoAppData, createEmptyAppData } from '../lib/demoData';
import {
  type AuthUserInfo,
  isFirebaseConfigured,
  isValidEmail,
  isValidRoomCode,
  normalizeEmail,
  normalizeRoomCode,
  pushRoomData,
  type RoomSecurityMeta,
  signInWithGoogle,
  signOutFromGoogle,
  subscribeToAuthState,
  subscribeToRoom,
} from '../lib/firebase';
import {
  applyThemeAndMode,
  loadAppData,
  loadColorMode,
  loadLocalBackup,
  loadSyncConfig,
  loadTheme,
  saveAppData,
  saveLocalBackup,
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

  const firebaseAvailable = isFirebaseConfigured();
  const [authUser, setAuthUser] = useState<AuthUserInfo | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(() => !firebaseAvailable);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [needsStandaloneBrowser, setNeedsStandaloneBrowser] = useState<boolean>(false);

  const [roomSecurityMeta, setRoomSecurityMeta] = useState<RoomSecurityMeta | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    firebaseAvailable && isValidRoomCode(normalizeRoomCode(loadSyncConfig().roomCode))
      ? 'connecting'
      : 'local'
  );
  const [syncMessage, setSyncMessage] = useState<string>('');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [localDirtyTick, setLocalDirtyTick] = useState<number>(0);

  const awaitingInitialRoomSyncRef = useRef<boolean>(false);
  const pushTimerRef = useRef<number | null>(null);
  const latestDataRef = useRef<AppData>(data);
  const latestRoleRef = useRef<PersonRole>(syncConfig.role);
  const latestAuthRef = useRef<AuthUserInfo | null>(authUser);
  const roomMetaRef = useRef<RoomSecurityMeta | null>(roomSecurityMeta);

  latestDataRef.current = data;
  latestRoleRef.current = syncConfig.role;
  latestAuthRef.current = authUser;
  roomMetaRef.current = roomSecurityMeta;

  useEffect(() => {
    if (!firebaseAvailable) {
      setAuthReady(true);
      setAuthUser(null);
      return;
    }
    const unsub = subscribeToAuthState((user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        setAuthError('');
        setNeedsStandaloneBrowser(false);
      } else {
        setRoomSecurityMeta(null);
        roomMetaRef.current = null;
      }
    });
    return () => unsub();
  }, [firebaseAvailable]);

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
      setRoomSecurityMeta(null);
      roomMetaRef.current = null;
      if (!normalized || !firebaseAvailable) {
        setSyncStatus('local');
        setSyncMessage('');
      } else if (!isValidRoomCode(normalized)) {
        setSyncStatus('local');
        setSyncMessage('Kambario kodas turi turėti bent 6 lotyniškus simbolius arba skaitmenis.');
      } else if (!latestAuthRef.current) {
        setSyncStatus('auth_required');
        setSyncMessage('Prisijunkite su „Google“, kad sinchronizuotumėte šį kambarį.');
      } else {
        setSyncStatus('connecting');
        setSyncMessage('Jungiamasi prie kambario...');
      }
    },
    [firebaseAvailable]
  );

  const signInGoogle = useCallback(async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError('');
    setNeedsStandaloneBrowser(false);
    const res = await signInWithGoogle();
    setAuthBusy(false);
    if (!res.ok) {
      setAuthError(res.error ?? 'Nepavyko prisijungti su „Google“.');
      setNeedsStandaloneBrowser(Boolean(res.needsStandaloneBrowser));
      return false;
    }
    return true;
  }, []);

  const signOutGoogle = useCallback(async (): Promise<void> => {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signOutFromGoogle();
    } finally {
      setAuthBusy(false);
    }
  }, []);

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
    if (!firebaseAvailable || !isValidRoomCode(code) || !authUser) return;
    if (awaitingInitialRoomSyncRef.current) return;

    if (pushTimerRef.current) window.clearTimeout(pushTimerRef.current);
    pushTimerRef.current = window.setTimeout(async () => {
      const result = await pushRoomData(
        code,
        latestDataRef.current,
        latestRoleRef.current,
        latestAuthRef.current,
        roomMetaRef.current
      );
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
  }, [localDirtyTick, firebaseAvailable, syncConfig.roomCode, authUser]);

  useEffect(() => {
    const code = normalizeRoomCode(syncConfig.roomCode);
    if (!firebaseAvailable || !isValidRoomCode(code)) {
      setSyncStatus('local');
      setRoomSecurityMeta(null);
      roomMetaRef.current = null;
      return;
    }

    if (!authReady) {
      setSyncStatus('connecting');
      return;
    }

    if (!authUser) {
      setSyncStatus('auth_required');
      setSyncMessage('Prisijunkite su „Google“, kad sinchronizuotumėte kambarį.');
      setRoomSecurityMeta(null);
      roomMetaRef.current = null;
      return;
    }

    setSyncStatus('connecting');
    setSyncMessage('Jungiamasi prie kambario...');
    awaitingInitialRoomSyncRef.current = true;
    const unsub = subscribeToRoom(
      code,
      authUser,
      (remoteData, _updatedBy, meta) => {
        setRoomSecurityMeta(meta);
        roomMetaRef.current = meta;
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
        // Kambarys debesyje dar nesukurtas – sukuriame jį su dabartinio vartotojo Google UID
        awaitingInitialRoomSyncRef.current = false;
        const initialMeta: RoomSecurityMeta = {
          ownerUid: authUser.uid,
          memberUids: [authUser.uid],
          invitedEmails: [],
        };
        setRoomSecurityMeta(initialMeta);
        roomMetaRef.current = initialMeta;
        void pushRoomData(code, latestDataRef.current, latestRoleRef.current, authUser, initialMeta).then((res) => {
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
  }, [firebaseAvailable, syncConfig.roomCode, authReady, authUser]);

  const forceSyncNow = useCallback(async () => {
    const code = normalizeRoomCode(syncConfig.roomCode);
    if (!firebaseAvailable || !isValidRoomCode(code)) return;
    if (!latestAuthRef.current) {
      setSyncStatus('auth_required');
      setSyncMessage('Prisijunkite su „Google“, kad galėtumėte sinchronizuoti.');
      return;
    }
    setSyncStatus('connecting');
    const result = await pushRoomData(
      code,
      latestDataRef.current,
      syncConfig.role,
      latestAuthRef.current,
      roomMetaRef.current
    );
    if (result.ok) {
      setSyncStatus('synced');
      setSyncMessage('Duomenys sėkmingai sinchronizuoti.');
      setLastSyncedAt(new Date().toISOString());
    } else {
      setSyncStatus('error');
      setSyncMessage(result.error ?? 'Nepavyko sinchronizuoti.');
    }
  }, [firebaseAvailable, syncConfig.roomCode, syncConfig.role]);

  const isRoomOwner = Boolean(
    authUser && roomSecurityMeta && roomSecurityMeta.ownerUid === authUser.uid
  );

  const invitePartnerEmail = useCallback(
    async (rawEmail: string): Promise<{ ok: boolean; error?: string }> => {
      const code = normalizeRoomCode(syncConfig.roomCode);
      const user = latestAuthRef.current;
      const meta = roomMetaRef.current;
      if (!firebaseAvailable || !isValidRoomCode(code) || !user || !meta) {
        return { ok: false, error: 'Pirma prisijunkite su „Google“ prie aktyvaus kambario.' };
      }
      if (meta.ownerUid !== user.uid) {
        return { ok: false, error: 'Pakviesti partnerį gali tik kambario savininkas.' };
      }
      const email = normalizeEmail(rawEmail);
      if (!isValidEmail(email)) {
        return { ok: false, error: 'Įveskite teisingą „Google“ el. pašto adresą.' };
      }
      if (meta.invitedEmails.includes(email)) {
        return { ok: true };
      }
      if (meta.invitedEmails.length >= 2) {
        return { ok: false, error: 'Kambaryje gali būti pakviesti daugiausiai 2 el. pašto adresai.' };
      }
      const nextMeta: RoomSecurityMeta = {
        ...meta,
        invitedEmails: [...meta.invitedEmails, email],
      };
      const res = await pushRoomData(code, latestDataRef.current, latestRoleRef.current, user, nextMeta);
      if (res.ok) {
        setRoomSecurityMeta(nextMeta);
        roomMetaRef.current = nextMeta;
        return { ok: true };
      }
      return { ok: false, error: res.error ?? 'Nepavyko išsaugoti pakvietimo.' };
    },
    [firebaseAvailable, syncConfig.roomCode]
  );

  const removeInvitedEmail = useCallback(
    async (emailToRemove: string): Promise<{ ok: boolean; error?: string }> => {
      const code = normalizeRoomCode(syncConfig.roomCode);
      const user = latestAuthRef.current;
      const meta = roomMetaRef.current;
      if (!firebaseAvailable || !isValidRoomCode(code) || !user || !meta) {
        return { ok: false, error: 'Kambarys neaktyvus.' };
      }
      if (meta.ownerUid !== user.uid) {
        return { ok: false, error: 'Pašalinti pakvietimą gali tik kambario savininkas.' };
      }
      const target = normalizeEmail(emailToRemove);
      const nextMeta: RoomSecurityMeta = {
        ...meta,
        invitedEmails: meta.invitedEmails.filter((e) => e !== target),
      };
      const res = await pushRoomData(code, latestDataRef.current, latestRoleRef.current, user, nextMeta);
      if (res.ok) {
        setRoomSecurityMeta(nextMeta);
        roomMetaRef.current = nextMeta;
        return { ok: true };
      }
      return { ok: false, error: res.error ?? 'Nepavyko pašalinti pakvietimo.' };
    },
    [firebaseAvailable, syncConfig.roomCode]
  );

  const [localBackupMeta, setLocalBackupMeta] = useState<{ savedAt: string; reason: string } | null>(() => {
    const existing = loadLocalBackup();
    return existing ? { savedAt: existing.savedAt, reason: existing.reason } : null;
  });

  const clearDemoData = useCallback(() => {
    const saved = saveLocalBackup(latestDataRef.current, 'Prieš išvalant pavyzdinius duomenis');
    if (saved) setLocalBackupMeta({ savedAt: saved.savedAt, reason: saved.reason });
    const clean = createEmptyAppData();
    saveAppData(clean);
    setData(clean);
    setLocalDirtyTick((t) => t + 1);
  }, []);

  const restoreDemoData = useCallback(() => {
    const saved = saveLocalBackup(latestDataRef.current, 'Prieš atkuriant pavyzdinius duomenis');
    if (saved) setLocalBackupMeta({ savedAt: saved.savedAt, reason: saved.reason });
    const demo = createDemoAppData();
    saveAppData(demo);
    setData(demo);
    setLocalDirtyTick((t) => t + 1);
  }, []);

  const importAppData = useCallback((imported: AppData) => {
    const saved = saveLocalBackup(latestDataRef.current, 'Prieš importuojant failą');
    if (saved) setLocalBackupMeta({ savedAt: saved.savedAt, reason: saved.reason });
    const next: AppData = { ...imported, isDemoData: false, updatedAt: new Date().toISOString() };
    saveAppData(next);
    setData(next);
    setLocalDirtyTick((t) => t + 1);
  }, []);

  const restoreLocalBackup = useCallback((): boolean => {
    const backup = loadLocalBackup();
    if (!backup) return false;
    const restored: AppData = { ...backup.data, updatedAt: new Date().toISOString() };
    saveAppData(restored);
    setData(restored);
    setLocalDirtyTick((t) => t + 1);
    return true;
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
    authUser,
    authReady,
    authBusy,
    authError,
    needsStandaloneBrowser,
    signInGoogle,
    signOutGoogle,
    roomSecurityMeta,
    isRoomOwner,
    invitePartnerEmail,
    removeInvitedEmail,
    syncStatus,
    syncMessage,
    lastSyncedAt,
    forceSyncNow,
    clearDemoData,
    restoreDemoData,
    importAppData,
    localBackupMeta,
    restoreLocalBackup,
  };
}
