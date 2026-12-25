const ALLOWED_PUSH_HOSTS = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'web.push.apple.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
];

export function isAllowedOrigin(origin) {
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

export function applyCors(req, res, methods = 'POST, OPTIONS') {
  const origin = req.headers?.origin || '';
  if (isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-push-secret');
}

export function verifyPushSecret(req, { allowQueryOrBearer = false } = {}) {
  const configuredSecret = (process.env.PUSH_API_SECRET || '').trim();
  if (!configuredSecret) return true;
  const headerSecret = String(req.headers?.['x-push-secret'] || '').trim();
  if (!allowQueryOrBearer) {
    return headerSecret === configuredSecret;
  }
  const querySecret = typeof req.query?.secret === 'string' ? req.query.secret.trim() : '';
  const authHeader = String(req.headers?.authorization || '').trim();
  const bearerSecret = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const provided = headerSecret || querySecret || bearerSecret;
  return provided === configuredSecret;
}

export function isValidPushEndpoint(endpoint) {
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

export function getVapidConfig() {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:tomas.jasikonis@gmail.com').trim();
  return { publicKey, privateKey, subject };
}
