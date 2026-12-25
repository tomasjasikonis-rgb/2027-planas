import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import { AppData, PersonRole } from '../types';

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY ?? '').trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '').trim(),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? '').trim(),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim(),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID ?? '').trim(),
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedAuth: Auth | null = null;

function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  return cachedApp;
}

function getDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedDb) cachedDb = getFirestore(app);
  return cachedDb;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (!cachedAuth) cachedAuth = getAuth(app);
  return cachedAuth;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const auth = getFirebaseAuth();
  const u = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({ providerId: p.providerId, email: p.email })) || [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

export interface AuthUserInfo {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  photoURL: string | null;
}

function toAuthUserInfo(user: User | null): AuthUserInfo | null {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email ? user.email.toLowerCase() : null,
    emailVerified: Boolean(user.emailVerified),
    displayName: user.displayName,
    photoURL: user.photoURL,
  };
}

export function subscribeToAuthState(
  onChange: (user: AuthUserInfo | null) => void
): Unsubscribe {
  const auth = getFirebaseAuth();
  if (!auth) {
    onChange(null);
    return () => {};
  }
  return onAuthStateChanged(auth, (user) => {
    onChange(toAuthUserInfo(user));
  });
}

export interface GoogleSignInResult {
  ok: boolean;
  user?: AuthUserInfo;
  error?: string;
  needsStandaloneBrowser?: boolean;
}

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  const auth = getFirebaseAuth();
  if (!auth) {
    return { ok: false, error: 'Firebase nesukonfigūruotas šiame aplinkos nustatyme.' };
  }

  if (typeof window !== 'undefined') {
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      return { ok: false, error: 'Peradresuojama į localhost prisijungimui...' };
    }
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const cred = await signInWithPopup(auth, provider);
    const info = toAuthUserInfo(cred.user);
    if (!info) {
      return { ok: false, error: 'Nepavyko gauti „Google“ paskyros duomenų.' };
    }
    return { ok: true, user: info };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: string }).code ?? '')
        : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      return {
        ok: false,
        needsStandaloneBrowser: true,
        error:
          'Naršyklė užblokavo arba uždarė „Google“ prisijungimo langą. Pabandykite dar kartą arba atidarykite tiesiogiai naršyklėje.',
      };
    }
    if (code === 'auth/unauthorized-domain') {
      return {
        ok: false,
        needsStandaloneBrowser: true,
        error:
          'Šis adresas dar neįsigaliojo „Google“ prisijungimui. Palaukite minutę ir perkraukite puslapį.',
      };
    }
    return {
      ok: false,
      error: 'Nepavyko prisijungti su „Google“. Patikrinkite interneto ryšį ir bandykite dar kartą.',
    };
  }
}

export async function signOutFromGoogle(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) return;
  await firebaseSignOut(auth);
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 40);
}

export function isValidRoomCode(code: string): boolean {
  return /^[A-Z0-9_-]{6,40}$/.test(code);
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase().slice(0, 120);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}

export function generateRoomCode(): string {
  const words = ['AISKUMAS', 'RAMYBE', 'SVIESA', 'KALNAS', 'RITMAS', 'TYLA'];
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(13);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const word = words[bytes[0] % words.length];
  let suffix = '';
  for (let i = 1; i < bytes.length; i += 1) {
    if (i === 5 || i === 9) suffix += '-';
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `${word}-${suffix}`;
}

export interface RoomSecurityMeta {
  ownerUid: string;
  memberUids: string[];
  invitedEmails: string[];
  isLegacyDoc?: boolean;
}

export interface RoomDocEnvelope {
  schemaVersion: number;
  ownerUid: string;
  memberUids: string[];
  invitedEmails: string[];
  updatedAt: string;
  updatedBy: PersonRole;
  payload: string;
}

function isPermissionDeniedError(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code ?? '')
      : '';
  const msg = err instanceof Error ? err.message : String(err);
  return code === 'permission-denied' || msg.toLowerCase().includes('insufficient permissions');
}

export function subscribeToRoom(
  roomCode: string,
  authUser: AuthUserInfo,
  onRemoteData: (data: AppData, updatedBy: PersonRole, meta: RoomSecurityMeta) => void,
  onStatus: (status: 'synced' | 'offline' | 'error', message?: string) => void,
  onMissingRoom?: () => void
): Unsubscribe | null {
  const db = getDb();
  const normalized = normalizeRoomCode(roomCode);
  if (!db || !isValidRoomCode(normalized) || !authUser?.uid) return null;

  const path = `rooms/${normalized}`;
  const ref = doc(db, 'rooms', normalized);
  let joinAttempted = false;
  let legacyUpgradeAttempted = false;

  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        const raw = snapshot.data() as Partial<RoomDocEnvelope>;
        if (typeof raw.payload !== 'string') return;

        let parsed: AppData;
        try {
          parsed = JSON.parse(raw.payload) as AppData;
        } catch {
          onStatus('error', 'Nepavyko perskaityti kambario duomenų.');
          return;
        }

        const hasOwner = typeof raw.ownerUid === 'string' && raw.ownerUid.length > 0;
        const memberUids = Array.isArray(raw.memberUids)
          ? raw.memberUids.filter((u): u is string => typeof u === 'string' && u.length > 0)
          : [];
        const invitedEmails = Array.isArray(raw.invitedEmails)
          ? raw.invitedEmails
              .filter((e): e is string => typeof e === 'string' && e.length > 0)
              .map((e) => e.toLowerCase())
          : [];

        if (!hasOwner) {
          // Vienkartinis seno kambario perkėlimas į Google Auth apsaugą (neprarandant jokių duomenų)
          const upgradedMeta: RoomSecurityMeta = {
            ownerUid: authUser.uid,
            memberUids: [authUser.uid],
            invitedEmails: [],
            isLegacyDoc: false,
          };
          onRemoteData(parsed, raw.updatedBy ?? 'as', upgradedMeta);
          if (!legacyUpgradeAttempted) {
            legacyUpgradeAttempted = true;
            const envelope: RoomDocEnvelope = {
              schemaVersion: 2,
              ownerUid: authUser.uid,
              memberUids: [authUser.uid],
              invitedEmails: [],
              updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
              updatedBy: raw.updatedBy === 'partneris' ? 'partneris' : 'as',
              payload: raw.payload,
            };
            void setDoc(ref, envelope, { merge: false }).catch((err) => {
              legacyUpgradeAttempted = false;
              logFirestoreError(err, OperationType.UPDATE, path);
            });
          }
          onStatus(snapshot.metadata.fromCache ? 'offline' : 'synced');
          return;
        }

        const isMember = memberUids.includes(authUser.uid);
        const userEmail = authUser.email?.toLowerCase() ?? '';
        const isInvited = Boolean(userEmail && authUser.emailVerified && invitedEmails.includes(userEmail));

        if (!isMember && isInvited && memberUids.length < 2) {
          // Automatinis pakviesto partnerio prisijungimas per atominį updateDoc (nesikerta su savininko redagavimais)
          const nextMembers = [...memberUids, authUser.uid];
          const nextMeta: RoomSecurityMeta = {
            ownerUid: raw.ownerUid!,
            memberUids: nextMembers,
            invitedEmails,
          };
          onRemoteData(parsed, raw.updatedBy ?? 'partneris', nextMeta);
          if (!joinAttempted) {
            joinAttempted = true;
            void updateDoc(ref, { memberUids: nextMembers }).catch((err) => {
              joinAttempted = false;
              logFirestoreError(err, OperationType.UPDATE, path);
              onStatus('error', 'Nepavyko priimti kambario pakvietimo. Patikrinkite ryšį.');
            });
          }
          onStatus(snapshot.metadata.fromCache ? 'offline' : 'synced');
          return;
        }

        onRemoteData(parsed, raw.updatedBy ?? 'partneris', {
          ownerUid: raw.ownerUid!,
          memberUids,
          invitedEmails,
        });
      } else if (!snapshot.metadata.fromCache) {
        onMissingRoom?.();
      }
      onStatus(snapshot.metadata.fromCache ? 'offline' : 'synced');
    },
    (err) => {
      logFirestoreError(err, OperationType.GET, path);
      if (isPermissionDeniedError(err)) {
        onStatus(
          'error',
          'Neturite prieigos prie šio kambario. Paprašykite kambario savininko pridėti jūsų „Google“ el. paštą nustatymuose.'
        );
      } else {
        onStatus('error', 'Nepavyko prisijungti prie Firestore. Patikrinkite ryšį.');
      }
    }
  );
}

export async function pushRoomData(
  roomCode: string,
  data: AppData,
  role: PersonRole,
  authUser: AuthUserInfo | null,
  meta?: RoomSecurityMeta | null
): Promise<{ ok: boolean; error?: string }> {
  const db = getDb();
  const normalized = normalizeRoomCode(roomCode);
  if (!db || !isValidRoomCode(normalized)) {
    return { ok: false, error: 'Neteisingas kambario kodas arba nesukonfigūruotas Firebase.' };
  }
  if (!authUser?.uid) {
    return { ok: false, error: 'Prisijunkite su „Google“, kad išsaugotumėte į debesį.' };
  }

  const ownerUid = meta?.ownerUid || authUser.uid;
  const memberUids =
    meta?.memberUids && meta.memberUids.length > 0
      ? meta.memberUids
      : [authUser.uid];
  const invitedEmails = (meta?.invitedEmails ?? []).slice(0, 2);

  const envelope: RoomDocEnvelope = {
    schemaVersion: 2,
    ownerUid,
    memberUids,
    invitedEmails,
    updatedAt: data.updatedAt,
    updatedBy: role,
    payload: JSON.stringify(data),
  };

  const path = `rooms/${normalized}`;
  try {
    const ref = doc(db, 'rooms', normalized);
    await setDoc(ref, envelope, { merge: false });
    return { ok: true };
  } catch (err) {
    logFirestoreError(err, OperationType.WRITE, path);
    if (isPermissionDeniedError(err)) {
      return {
        ok: false,
        error: 'Neturite leidimo keisti šio kambario. Prisijunkite su pakviesta „Google“ paskyra.',
      };
    }
    return { ok: false, error: 'Nepavyko išsaugoti į Firestore – pakeitimai saugomi lokaliai.' };
  }
}
