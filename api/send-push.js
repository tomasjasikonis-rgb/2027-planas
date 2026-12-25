import * as webpushModule from 'web-push';
import { applyCors, getVapidConfig, isValidPushEndpoint, verifyPushSecret } from './_shared.js';

const webpush = webpushModule.default ?? webpushModule;

export default async function handler(req, res) {
  applyCors(req, res, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  if (!verifyPushSecret(req)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  const { publicKey: vapidPublicKey, privateKey: vapidPrivateKey, subject: vapidSubject } = getVapidConfig();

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
