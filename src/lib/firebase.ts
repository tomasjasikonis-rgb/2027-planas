import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  onSnapshot,
  setDoc,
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

function getDb(): Firestore | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!cachedDb) cachedDb = getFirestore(cachedApp);
  return cachedDb;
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

export function generateRoomCode(): string {
  const words = ['AISKUMAS', 'RAMYBE', 'SVIESA', 'KALNAS', 'RITMAS', 'TYLA'];
  const word = words[Math.floor(Math.random() * words.length)];
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${word}-${num}`;
}

export interface RoomDocEnvelope {
  schemaVersion: number;
  updatedAt: string;
  updatedBy: PersonRole;
  payload: string;
}

export function subscribeToRoom(
  roomCode: string,
  onRemoteData: (data: AppData, updatedBy: PersonRole) => void,
  onStatus: (status: 'synced' | 'offline' | 'error', message?: string) => void,
  onMissingRoom?: () => void
): Unsubscribe | null {
  const db = getDb();
  const normalized = normalizeRoomCode(roomCode);
  if (!db || !isValidRoomCode(normalized)) return null;

  const ref = doc(db, 'rooms', normalized);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        const raw = snapshot.data() as Partial<RoomDocEnvelope>;
        if (typeof raw.payload === 'string') {
          try {
            const parsed = JSON.parse(raw.payload) as AppData;
            onRemoteData(parsed, raw.updatedBy ?? 'partneris');
          } catch {
            onStatus('error', 'Nepavyko perskaityti kambario duomenų.');
            return;
          }
        }
      } else if (!snapshot.metadata.fromCache) {
        onMissingRoom?.();
      }
      onStatus(snapshot.metadata.fromCache ? 'offline' : 'synced');
    },
    (err) => {
      console.error('Firestore sinchronizacijos klaida:', err);
      onStatus('error', 'Nepavyko prisijungti prie Firestore. Patikrinkite taisykles ir ryšį.');
    }
  );
}

export async function pushRoomData(
  roomCode: string,
  data: AppData,
  role: PersonRole
): Promise<{ ok: boolean; error?: string }> {
  const db = getDb();
  const normalized = normalizeRoomCode(roomCode);
  if (!db || !isValidRoomCode(normalized)) {
    return { ok: false, error: 'Neteisingas kambario kodas arba nesukonfigūruotas Firebase.' };
  }

  const envelope: RoomDocEnvelope = {
    schemaVersion: 1,
    updatedAt: data.updatedAt,
    updatedBy: role,
    payload: JSON.stringify(data),
  };

  try {
    const ref = doc(db, 'rooms', normalized);
    await setDoc(ref, envelope, { merge: false });
    return { ok: true };
  } catch (err) {
    console.error('Firestore įrašymo klaida:', err);
    return { ok: false, error: 'Nepavyko išsaugoti į Firestore – pakeitimai saugomi lokaliai.' };
  }
}
