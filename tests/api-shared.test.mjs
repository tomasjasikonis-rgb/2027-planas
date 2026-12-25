import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCors, isAllowedOrigin, isValidPushEndpoint, verifyPushSecret } from '../api/_shared.js';
import sendPushHandler from '../api/send-push.js';

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    body: null,
    headers,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      return this;
    },
  };
}

test('isAllowedOrigin permits primary Vercel app and localhost only', () => {
  assert.equal(isAllowedOrigin('https://2027-planas.vercel.app'), true);
  assert.equal(isAllowedOrigin('https://planeris-a8e96.web.app'), false);
  assert.equal(isAllowedOrigin('http://localhost:5173'), true);
  assert.equal(isAllowedOrigin('https://evil.example.com'), false);
  assert.equal(isAllowedOrigin(''), false);
});

test('isValidPushEndpoint allows trusted HTTPS Web Push hosts and rejects arbitrary URLs', () => {
  assert.equal(isValidPushEndpoint('https://fcm.googleapis.com/fcm/send/abc'), true);
  assert.equal(isValidPushEndpoint('https://web.push.apple.com/xyz'), true);
  assert.equal(isValidPushEndpoint('https://wns2.notify.windows.com/abc'), true);
  assert.equal(isValidPushEndpoint('http://fcm.googleapis.com/insecure'), false);
  assert.equal(isValidPushEndpoint('https://attacker.com/push'), false);
  assert.equal(isValidPushEndpoint(null), false);
});

test('verifyPushSecret checks header and optional query/bearer modes', () => {
  const prev = process.env.PUSH_API_SECRET;
  process.env.PUSH_API_SECRET = 'top-secret';
  try {
    assert.equal(verifyPushSecret({ headers: { 'x-push-secret': 'top-secret' } }), true);
    assert.equal(verifyPushSecret({ headers: { 'x-push-secret': 'nope' } }), false);
    assert.equal(
      verifyPushSecret({ headers: { authorization: 'Bearer top-secret' } }, { allowQueryOrBearer: true }),
      true
    );
    assert.equal(
      verifyPushSecret({ headers: {}, query: { secret: 'top-secret' } }, { allowQueryOrBearer: true }),
      true
    );
  } finally {
    if (prev === undefined) delete process.env.PUSH_API_SECRET;
    else process.env.PUSH_API_SECRET = prev;
  }
});

test('applyCors sets Access-Control-Allow-Origin for trusted origins', () => {
  const res = createMockRes();
  applyCors({ headers: { origin: 'https://2027-planas.vercel.app' } }, res);
  assert.equal(res.headers['access-control-allow-origin'], 'https://2027-planas.vercel.app');
  assert.equal(res.headers.vary, 'Origin');
});

test('send-push rejects unauthorized requests and invalid subscription endpoints', async () => {
  const prevEnv = { ...process.env };
  process.env.PUSH_API_SECRET = 'push-sec';
  process.env.VAPID_PUBLIC_KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
  process.env.VAPID_PRIVATE_KEY = 'UUxI4O8-FbRouAf7-7OTt9GH4o-5s2f_5s2f_5s2f_4';
  try {
    const unauthRes = createMockRes();
    await sendPushHandler(
      { method: 'POST', headers: { origin: 'https://2027-planas.vercel.app', 'x-push-secret': 'bad' }, body: {} },
      unauthRes
    );
    assert.equal(unauthRes.statusCode, 401);

    const invalidSubRes = createMockRes();
    await sendPushHandler(
      {
        method: 'POST',
        headers: { origin: 'https://2027-planas.vercel.app', 'x-push-secret': 'push-sec' },
        body: { subscriptions: [{ endpoint: 'https://evil.example.com/hook', keys: { p256dh: 'a', auth: 'b' } }] },
      },
      invalidSubRes
    );
    assert.equal(invalidSubRes.statusCode, 400);
  } finally {
    process.env = prevEnv;
  }
});

test('firestoreAuth mints RS256 JWT and caches OAuth2 Bearer token', async () => {
  const crypto = await import('node:crypto');
  const {
    getFirestoreAuthHeaders,
    isServiceAccountConfigured,
    resetFirestoreAuthCache,
  } = await import('../api/_firestoreAuth.js');

  const prevEnv = { ...process.env };
  const originalFetch = globalThis.fetch;
  resetFirestoreAuthCache();

  try {
    delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    delete process.env.FIREBASE_CLIENT_EMAIL;
    delete process.env.FIREBASE_PRIVATE_KEY;
    assert.equal(isServiceAccountConfigured(), false);
    assert.deepEqual(await getFirestoreAuthHeaders(), {});

    const { privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });

    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({
      client_email: 'test-sa@planeris-a8e96.iam.gserviceaccount.com',
      private_key: privateKey,
      token_uri: 'https://oauth2.googleapis.com/token',
    });

    let tokenCalls = 0;
    globalThis.fetch = async (url, opts) => {
      tokenCalls += 1;
      assert.equal(url, 'https://oauth2.googleapis.com/token');
      assert.ok(String(opts.body).includes('assertion='));
      return {
        ok: true,
        status: 200,
        async json() {
          return { access_token: 'mock-access-token', expires_in: 3600 };
        },
      };
    };

    assert.equal(isServiceAccountConfigured(), true);
    const h1 = await getFirestoreAuthHeaders();
    const h2 = await getFirestoreAuthHeaders();
    assert.deepEqual(h1, { Authorization: 'Bearer mock-access-token' });
    assert.deepEqual(h2, { Authorization: 'Bearer mock-access-token' });
    assert.equal(tokenCalls, 1);
  } finally {
    resetFirestoreAuthCache();
    globalThis.fetch = originalFetch;
    process.env = prevEnv;
  }
});
