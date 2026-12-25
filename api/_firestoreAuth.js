import crypto from 'node:crypto';

const GOOGLE_TOKEN_URI = 'https://oauth2.googleapis.com/token';
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';

let cachedToken = null;
let cachedTokenExpiresAt = 0;

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function parseServiceAccountFromEnv() {
  const rawJson = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const text = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf8');
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.client_email === 'string' && typeof parsed.private_key === 'string') {
        return {
          clientEmail: parsed.client_email.trim(),
          privateKey: parsed.private_key.replace(/\\n/g, '\n'),
          tokenUri: typeof parsed.token_uri === 'string' && parsed.token_uri ? parsed.token_uri : GOOGLE_TOKEN_URI,
        };
      }
    } catch {
      return null;
    }
  }

  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  if (clientEmail && privateKey) {
    return { clientEmail, privateKey, tokenUri: GOOGLE_TOKEN_URI };
  }
  return null;
}

export function isServiceAccountConfigured() {
  return Boolean(parseServiceAccountFromEnv());
}

export function createServiceAccountJwt(sa, nowSec = Math.floor(Date.now() / 1000)) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: sa.clientEmail,
      scope: FIRESTORE_SCOPE,
      aud: sa.tokenUri || GOOGLE_TOKEN_URI,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signingInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = signer
    .sign(sa.privateKey)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${signingInput}.${signature}`;
}

export async function getFirestoreAuthHeaders() {
  const sa = parseServiceAccountFromEnv();
  if (!sa) return {};

  const nowMs = Date.now();
  if (cachedToken && nowMs < cachedTokenExpiresAt - 60_000) {
    return { Authorization: `Bearer ${cachedToken}` };
  }

  const assertion = createServiceAccountJwt(sa);
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  }).toString();

  const res = await fetch(sa.tokenUri || GOOGLE_TOKEN_URI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Service account token exchange failed (${res.status}): ${text.slice(0, 160)}`);
  }

  const data = await res.json();
  if (!data || typeof data.access_token !== 'string') {
    throw new Error('Service account token response missing access_token');
  }

  const expiresInSec = Number(data.expires_in) || 3600;
  cachedToken = data.access_token;
  cachedTokenExpiresAt = nowMs + expiresInSec * 1000;
  return { Authorization: `Bearer ${cachedToken}` };
}

export function resetFirestoreAuthCache() {
  cachedToken = null;
  cachedTokenExpiresAt = 0;
}
