import * as webpushModule from 'web-push';

const webpush = webpushModule.default ?? webpushModule;

const ALLOWED_PUSH_HOSTS = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'web.push.apple.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
];

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (
    origin === 'https://planeris-a8e96.web.app' ||
    origin === 'https://planeris-a8e96.firebaseapp.com'
  ) {
    return true;
  }
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

function isValidPushEndpoint(endpoint) {
  if (typeof endpoint !== 'string') return false;
  try {
    const parsed = new URL(endpoint);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_PUSH_HOSTS.includes(host)) return true;
    if (host.endsWith('.notify.windows.com')) return true;
    if (host.endsWith('.push.apple.com')) return true;
    return false;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-push-secret');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const configuredSecret = (process.env.PUSH_API_SECRET || '').trim();
  if (configuredSecret) {
    const providedSecret = String(req.headers['x-push-secret'] || '').trim();
    if (providedSecret !== configuredSecret) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
  }

  const vapidPublicKey = (process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || '').trim();
  const vapidPrivateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const vapidSubject = (process.env.VAPID_SUBJECT || 'mailto:tomas.jasikonis@gmail.com').trim();

  if (!vapidPublicKey || !vapidPrivateKey) {
    return res.status(500).json({ ok: false, error: 'VAPID keys are not configured on the server' });
  }

  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const rawSubs = Array.isArray(body.subscriptions) ? body.subscriptions.slice(0, 10) : [];
  const validSubs = rawSubs.filter(
    (s) =>
      s &&
      isValidPushEndpoint(s.endpoint) &&
      s.keys &&
      typeof s.keys.p256dh === 'string' &&
      typeof s.keys.auth === 'string'
  );

  if (validSubs.length === 0) {
    return res.status(400).json({ ok: false, error: 'No valid push subscriptions provided' });
  }

  const title = String(body.title || 'Aiškumo Metai 2027').trim().slice(0, 100);
  const message = String(body.body || 'Naujas pranešimas').trim().slice(0, 300);
  const tag = String(body.tag || 'aiskumo-metai-ping').trim().slice(0, 60);
  const rawUrl = String(body.url || '/').trim();
  const safeUrl =
    rawUrl.startsWith('/') ||
    rawUrl.startsWith('https://planeris-a8e96.web.app') ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app(\/|$)/i.test(rawUrl)
      ? rawUrl
      : '/';

  const urgent = Boolean(body.urgent);
  const payload = JSON.stringify({ title, body: message, url: safeUrl, tag, urgent });

  const results = await Promise.allSettled(
    validSubs.map((sub) =>
      webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
        payload,
        { TTL: 86400, urgency: 'high' }
      )
    )
  );

  let sent = 0;
  let failed = 0;
  const expiredEndpoints = [];

  results.forEach((result, idx) => {
    if (result.status === 'fulfilled') {
      sent += 1;
    } else {
      failed += 1;
      const statusCode = result.reason && result.reason.statusCode;
      if (statusCode === 404 || statusCode === 410) {
        expiredEndpoints.push(validSubs[idx].endpoint);
      }
    }
  });

  return res.status(200).json({ ok: sent > 0, sent, failed, expiredEndpoints });
}
