import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/voice-assistant.js';

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    body: null,
    ended: false,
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
      this.ended = true;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
  return res;
}

function createReq(overrides = {}) {
  return {
    method: 'POST',
    headers: {
      origin: 'https://2027-planas.vercel.app',
      'x-push-secret': 'test-secret',
    },
    body: {
      text: 'Pridėti nupirkti pieno',
      todayDate: '2027-01-10',
      selectedDate: '2027-01-10',
      viewMode: 'as',
      partnerName: 'Partneris',
    },
    ...overrides,
  };
}

function geminiOkResponse(payloadObj) {
  return {
    ok: true,
    status: 200,
    async json() {
      return {
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify(payloadObj) }],
            },
          },
        ],
      };
    },
  };
}

function geminiErrorResponse(status, text = 'Error') {
  return {
    ok: false,
    status,
    async text() {
      return text;
    },
  };
}

test('retries up to 3 times on HTTP 503 and succeeds on 4th attempt', async () => {
  const originalFetch = globalThis.fetch;
  const prevEnv = { ...process.env };
  process.env.GEMINI_API_KEY = 'fake-key';
  process.env.PUSH_API_SECRET = 'test-secret';
  process.env.VOICE_RETRY_DELAY_MS = '0';
  delete process.env.GEMINI_MODEL;

  let calls = 0;
  const calledModels = [];
  globalThis.fetch = async (url) => {
    calls += 1;
    const match = String(url).match(/models\/([^:]+):generateContent/);
    calledModels.push(match ? match[1] : '');
    if (calls <= 3) {
      return geminiErrorResponse(503, 'Overloaded');
    }
    return geminiOkResponse({
      summary: 'Pridėtas pienas į pirkinius',
      actions: [{ type: 'add_list_item', category: 'pirkiniai', title: 'Pienas', scope: 'bendras' }],
    });
  };

  try {
    const res = createMockRes();
    await handler(createReq(), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(calls, 4);
    assert.deepEqual(calledModels, [
      'gemini-flash-latest',
      'gemini-flash-latest',
      'gemini-flash-latest',
      'gemini-flash-latest',
    ]);
    assert.equal(res.body.actions.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
    process.env = prevEnv;
  }
});

test('falls back to backup Gemini model when primary model keeps returning 503', async () => {
  const originalFetch = globalThis.fetch;
  const prevEnv = { ...process.env };
  process.env.GEMINI_API_KEY = 'fake-key';
  process.env.PUSH_API_SECRET = 'test-secret';
  process.env.VOICE_RETRY_DELAY_MS = '0';
  delete process.env.GEMINI_MODEL;

  const calledModels = [];
  globalThis.fetch = async (url) => {
    const match = String(url).match(/models\/([^:]+):generateContent/);
    const model = match ? match[1] : '';
    calledModels.push(model);
    if (model === 'gemini-flash-latest') {
      return geminiErrorResponse(503, 'Primary overloaded');
    }
    return geminiOkResponse({
      summary: 'Paruošta su atsarginiu modeliu',
      actions: [{ type: 'add_task', text: 'Nupirkti pieno', date: '2027-01-10', timeSlot: 'diena' }],
    });
  };

  try {
    const res = createMockRes();
    await handler(createReq(), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(calledModels.filter((m) => m === 'gemini-flash-latest').length, 4);
    assert.equal(calledModels.at(-1), 'gemini-flash-lite-latest');
  } finally {
    globalThis.fetch = originalFetch;
    process.env = prevEnv;
  }
});

test('returns HTTP 503 when all Gemini models are overloaded', async () => {
  const originalFetch = globalThis.fetch;
  const prevEnv = { ...process.env };
  process.env.GEMINI_API_KEY = 'fake-key';
  process.env.PUSH_API_SECRET = 'test-secret';
  process.env.VOICE_RETRY_DELAY_MS = '0';
  delete process.env.GEMINI_MODEL;

  globalThis.fetch = async () => geminiErrorResponse(503, 'Service Unavailable');

  try {
    const res = createMockRes();
    await handler(createReq(), res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.ok, false);
  } finally {
    globalThis.fetch = originalFetch;
    process.env = prevEnv;
  }
});

test('strips alarm emoji ⏰ from send_partner_ping actions to protect MacroDroid', async () => {
  const originalFetch = globalThis.fetch;
  const prevEnv = { ...process.env };
  process.env.GEMINI_API_KEY = 'fake-key';
  process.env.PUSH_API_SECRET = 'test-secret';
  process.env.VOICE_RETRY_DELAY_MS = '0';
  delete process.env.GEMINI_MODEL;

  globalThis.fetch = async () =>
    geminiOkResponse({
      summary: 'Paruošta žinutė partneriui',
      actions: [{ type: 'send_partner_ping', message: '⏰ Nepamiršk kavos! ⏰' }],
    });

  try {
    const res = createMockRes();
    await handler(createReq(), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.actions[0].message.includes('⏰'), false);
    assert.equal(res.body.actions[0].message, 'Nepamiršk kavos!');
  } finally {
    globalThis.fetch = originalFetch;
    process.env = prevEnv;
  }
});

test('rejects unauthorized requests when PUSH_API_SECRET does not match', async () => {
  const prevEnv = { ...process.env };
  process.env.GEMINI_API_KEY = 'fake-key';
  process.env.PUSH_API_SECRET = 'expected-secret';

  try {
    const res = createMockRes();
    await handler(
      createReq({ headers: { origin: 'https://2027-planas.vercel.app', 'x-push-secret': 'wrong' } }),
      res
    );
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.ok, false);
  } finally {
    process.env = prevEnv;
  }
});
