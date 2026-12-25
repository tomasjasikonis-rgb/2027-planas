import { PersonRole, PushSubscriptionRecord } from '../types';

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '').trim();
const PUSH_API_SECRET = (import.meta.env.VITE_PUSH_API_SECRET ?? '').trim();

function resolvePushApiUrl(): string {
  const explicit = (import.meta.env.VITE_PUSH_API_URL ?? '').trim();
  if (explicit) return explicit;
  if (
    typeof window !== 'undefined' &&
    /(planeris-a8e96\.web\.app|planeris-a8e96\.firebaseapp\.com)$/i.test(window.location.hostname)
  ) {
    return 'https://2027-planas.vercel.app/api/send-push';
  }
  return '/api/send-push';
}

const PUSH_API_URL = resolvePushApiUrl();

export function isWebPushConfigured(): boolean {
  return Boolean(VAPID_PUBLIC_KEY);
}

export interface PushEnvironmentInfo {
  supported: boolean;
  isIOS: boolean;
  isStandalone: boolean;
  permission: NotificationPermission | 'unsupported';
}

export function getPushEnvironmentInfo(): PushEnvironmentInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { supported: false, isIOS: false, isStandalone: false, permission: 'unsupported' };
  }
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const permission: NotificationPermission | 'unsupported' = 'Notification' in window ? Notification.permission : 'unsupported';
  return { supported, isIOS, isStandalone, permission };
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Įrenginys';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone';
  if (/iPad/i.test(ua)) return 'iPad';
  if (/Android/i.test(ua)) return 'Android';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows';
  return 'Naršyklė';
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function getReadyRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing?.active) return existing;
    const ready = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 6000)),
    ]);
    return ready;
  } catch {
    return null;
  }
}

export async function getCurrentDevicePushEndpoint(): Promise<string | null> {
  const reg = await getReadyRegistration();
  if (!reg?.pushManager) return null;
  try {
    const sub = await reg.pushManager.getSubscription();
    return sub?.endpoint ?? null;
  } catch {
    return null;
  }
}

export async function subscribeCurrentDeviceToPush(): Promise<
  { ok: true; subscription: PushSubscriptionRecord } | { ok: false; error: string }
> {
  const env = getPushEnvironmentInfo();
  if (!isWebPushConfigured()) {
    return { ok: false, error: 'Push raktas (VAPID) dar nesukonfigūruotas šiame aplanke.' };
  }
  if (env.isIOS && !env.isStandalone) {
    return {
      ok: false,
      error: 'iPhone telefone pirmiausia atidarykite programėlę per pradinio ekrano piktogramą (ne Safari).',
    };
  }
  if (!env.supported) {
    return { ok: false, error: 'Ši naršyklė nepalaiko foninių Push pranešimų.' };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    return {
      ok: false,
      error: 'Pranešimų leidimas užblokuotas. Įjunkite jį naršyklės arba telefono nustatymuose.',
    };
  }

  const reg = await getReadyRegistration();
  if (!reg?.pushManager) {
    return {
      ok: false,
      error: 'Service Worker dar neaktyvus – perkraukite puslapį ir bandykite dar kartą.',
    };
  }

  try {
    let sub = await reg.pushManager.getSubscription();
    const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
    if (sub) {
      // Jei pasikeitė VAPID raktas, persiprenumeruojame
      try {
        const existingKey = sub.options?.applicationServerKey;
        if (existingKey) {
          const existingBytes = new Uint8Array(existingKey);
          const sameKey =
            existingBytes.length === applicationServerKey.length &&
            existingBytes.every((b, idx) => b === applicationServerKey[idx]);
          if (!sameKey) {
            await sub.unsubscribe();
            sub = null;
          }
        }
      } catch {
        // ignore key compare errors
      }
    }

    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
    }

    const json = sub.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return { ok: false, error: 'Nepavyko gauti galiojančios Push prenumeratos.' };
    }

    return {
      ok: true,
      subscription: {
        endpoint: json.endpoint,
        keys: {
          p256dh: json.keys.p256dh,
          auth: json.keys.auth,
        },
        deviceLabel: detectDeviceLabel(),
        updatedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    console.error('Push prenumeratos klaida:', err);
    return { ok: false, error: 'Nepavyko įjungti Push pranešimų šiame įrenginyje.' };
  }
}

export async function unsubscribeCurrentDeviceFromPush(): Promise<string | null> {
  const reg = await getReadyRegistration();
  if (!reg?.pushManager) return null;
  try {
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return null;
    const endpoint = sub.endpoint;
    await sub.unsubscribe();
    return endpoint;
  } catch {
    return null;
  }
}

export function upsertPushSubscription(
  existing: Partial<Record<PersonRole, PushSubscriptionRecord[]>> | undefined,
  role: PersonRole,
  sub: PushSubscriptionRecord
): Partial<Record<PersonRole, PushSubscriptionRecord[]>> {
  const current = existing?.[role] ?? [];
  const filtered = current.filter((item) => item.endpoint !== sub.endpoint);
  return {
    ...(existing ?? {}),
    [role]: [sub, ...filtered].slice(0, 5),
  };
}

export function removePushEndpoints(
  existing: Partial<Record<PersonRole, PushSubscriptionRecord[]>> | undefined,
  role: PersonRole,
  endpoints: string[]
): Partial<Record<PersonRole, PushSubscriptionRecord[]>> {
  if (!endpoints.length) return existing ?? {};
  const set = new Set(endpoints);
  const current = existing?.[role] ?? [];
  return {
    ...(existing ?? {}),
    [role]: current.filter((item) => !set.has(item.endpoint)),
  };
}

export interface SendPushResult {
  ok: boolean;
  sent: number;
  failed: number;
  expiredEndpoints: string[];
  error?: string;
}

export async function sendWebPushNotification(params: {
  subscriptions: PushSubscriptionRecord[];
  title: string;
  body: string;
  url?: string;
  tag?: string;
  urgent?: boolean;
}): Promise<SendPushResult> {
  if (!params.subscriptions.length) {
    return { ok: false, sent: 0, failed: 0, expiredEndpoints: [], error: 'Nėra prijungtų įrenginių.' };
  }
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (PUSH_API_SECRET) headers['x-push-secret'] = PUSH_API_SECRET;
    const res = await fetch(PUSH_API_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subscriptions: params.subscriptions.map((s) => ({ endpoint: s.endpoint, keys: s.keys })),
        title: params.title,
        body: params.body,
        url: params.url ?? '/',
        tag: params.tag ?? 'aiskumo-metai-ping',
        urgent: Boolean(params.urgent),
      }),
    });
    const payload = (await res.json().catch(() => ({}))) as Partial<SendPushResult>;
    if (!res.ok) {
      return {
        ok: false,
        sent: payload.sent ?? 0,
        failed: payload.failed ?? params.subscriptions.length,
        expiredEndpoints: Array.isArray(payload.expiredEndpoints) ? payload.expiredEndpoints : [],
        error: payload.error ?? `Serverio klaida (${res.status})`,
      };
    }
    return {
      ok: Boolean(payload.ok),
      sent: payload.sent ?? 0,
      failed: payload.failed ?? 0,
      expiredEndpoints: Array.isArray(payload.expiredEndpoints) ? payload.expiredEndpoints : [],
    };
  } catch (err) {
    console.error('Push siuntimo klaida:', err);
    return {
      ok: false,
      sent: 0,
      failed: params.subscriptions.length,
      expiredEndpoints: [],
      error: 'Nepavyko pasiekti Push serverio.',
    };
  }
}
