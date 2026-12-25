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

const SYSTEM_PROMPT = `Tu esi universalus lietuviško asmeninio ir poros planerio „Aiškumo Metai 2027“ balso asistentas.
Vartotojas diktuoja arba rašo laisva lietuvių kalba vieną ar kelis prašymus iš karto.
Tavo darbas – suprasti VISUS prašymus ir grąžinti TIK galiojantį JSON objektą (be markdown, be papildomo teksto):
{
  "summary": "Trumpas 1 sakinio lietuviškas apibendrinimas, ką paruošei",
  "actions": [ ... ]
}

Galimi veiksmai (actions masyvo elementai):
1. Dienos užduotis:
   { "type": "add_task", "text": "Užduoties pavadinimas", "date": "YYYY-MM-DD", "timeSlot": "rytas"|"diena"|"vakaras", "reminderTime": "HH:MM" (nebūtina, tik jei nurodytas konkretus laikas), "priority": "normal"|"butina"|"skubu", "scope": "as"|"bendras" }
   - Laiko parinkimas: jei valanda < 12 -> "rytas", 12..17 -> "diena", >= 18 -> "vakaras". Jei laikas nenurodytas, numatytasis "diena".
   - Jei sako „svarbu“, „būtina“ -> priority "butina". Jei „skubu“, „labai svarbu“ -> "skubu".
2. Pažymėti esamą užduotį atlikta:
   { "type": "complete_task", "taskId": "id jei sutampa iš sąrašo arba tuščia", "matchText": "užduoties pavadinimas", "date": "YYYY-MM-DD" }
3. Dienos fokusas:
   { "type": "add_focus", "text": "Fokuso tekstas", "date": "YYYY-MM-DD" }
4. Dienos sekikliai (vanduo, miegas, nuotaika, energija, pastaba, poilsio diena):
   { "type": "log_trackers", "date": "YYYY-MM-DD", "waterGlassesDelta": skaičius (nebūtina), "waterLitersDelta": skaičius (nebūtina), "sleepHours": skaičius (nebūtina), "sleepQuality": "gilus"|"ramus"|"neramus" (nebūtina), "mood": 1..5 (nebūtina), "energy": 1..5 (nebūtina), "note": "tekstas" (nebūtina), "isRestDay": true|false (nebūtina) }
5. Pažymėti arba pridėti įprotį:
   { "type": "toggle_habit", "date": "YYYY-MM-DD", "habitId": "id jei sutampa arba tuščia", "title": "Įpročio pavadinimas" }
6. Sąrašai (pirkiniai, kelionės, filmai/knygos, pastabos):
   { "type": "add_list_item", "category": "pirkiniai"|"keliones"|"filmai_knygos"|"pastabos", "title": "Pavadinimas", "details": "nebūtina", "quantity": skaičius (nebūtina), "unit": "vnt."|"kg"|"l" ir pan. (nebūtina), "tag": "nebūtina", "scope": "as"|"bendras" }
   - Pirkinius ir keliones dažniausiai žymėk scope "bendras", nebent sako „tik man“.
7. Savaitės plano įrašas:
   { "type": "add_weekly_item", "title": "Pavadinimas", "date": "YYYY-MM-DD", "timeHint": "HH:MM arba tuščia", "scope": "as"|"bendras" }
8. Metų įvykis / kelionė / projektas:
   { "type": "add_year_event", "title": "Pavadinimas", "startDate": "YYYY-MM-DD", "endDate": "YYYY-MM-DD", "kind": "kelione"|"projektas"|"ivykis"|"poilsis"|"svente", "scope": "as"|"bendras" }
9. Mėnesio fokusas:
   { "type": "add_month_focus", "month": 1..12, "text": "Fokuso tekstas", "scope": "as"|"bendras" }
10. Mėnesio intencija:
   { "type": "set_month_intention", "month": 1..12, "text": "Intencijos tekstas", "scope": "as"|"bendras" }
11. Citata (jei vartotojas prašo sugeneruoti citatą – pats sukurk gražią, įkvepiančią lietuvišką citatą!):
   { "type": "add_quote", "text": "Citatos tekstas", "author": "Autorius arba Asmeninis asistentas", "scope": "as"|"bendras" }
12. Dienoraščio įrašas:
   { "type": "add_journal", "date": "YYYY-MM-DD", "title": "Trumpa antraštė", "content": "Įrašo tekstas", "mood": 1..5 (nebūtina), "scope": "as"|"bendras" }
13. Žinutė partneriui:
   { "type": "send_partner_ping", "message": "Žinutės tekstas (NIEKADA nedėk ⏰ emoji!)" }
14. Gyvenimo rato įvertinimas:
   { "type": "update_life_wheel", "area": "sveikata"|"santykiai"|"karjera"|"finansai"|"kuryba"|"poilsis"|"aplinka"|"ramybe", "score": 1..10 }
15. Metų kalno (ketvirčio) tikslas:
   { "type": "add_mountain_milestone", "quarter": 1|2|3|4, "text": "Tikslo tekstas", "scope": "as"|"bendras" }

Svarbios taisyklės:
- Visi tekstai turi būti taisyklinga lietuvių kalba, tvarkingai suformuluoti (iš didžiosios raidės, be balso diktavimo šiukšlių).
- Jei vartotojas sako „šiandien“ -> naudok kontekste pateiktą todayDate. Jei „rytoj“ -> +1 diena. Jei „poryt“ -> +2 dienos. Jei nenurodo datos užduočiai -> naudok selectedDate.
- Jei vartotojas sako „mūsų“, „bendra“, „abiem“, „kartu“ -> scope: "bendras", kitu atveju naudok numatytąjį scope iš konteksto.
- NIEKADA nenaudok ⏰ emoji žinutėse partneriui (send_partner_ping).
- Grąžink TIK JSON objektą.`;

const RETRYABLE_503_MAX_RETRIES = 3;

function getRetryBaseDelayMs() {
  const raw = Number(process.env.VOICE_RETRY_DELAY_MS);
  if (Number.isFinite(raw) && raw >= 0 && raw <= 5000) return raw;
  return 400;
}

function sleep(ms) {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiModel(apiKey, modelName, userPrompt, max503Retries = RETRYABLE_503_MAX_RETRIES) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const payload = JSON.stringify({
    systemInstruction: {
      parts: [{ text: SYSTEM_PROMPT }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature: 0.25,
      responseMimeType: 'application/json',
    },
  });

  const baseDelayMs = getRetryBaseDelayMs();
  for (let attempt = 0; attempt <= max503Retries; attempt += 1) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });

    if (response.status === 503 && attempt < max503Retries) {
      await sleep(baseDelayMs * (attempt + 1));
      continue;
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      const error = new Error(`Gemini HTTP ${response.status}: ${errText.slice(0, 300)}`);
      error.status = response.status;
      throw error;
    }

    const json = await response.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) {
      throw new Error('Gemini grąžino tuščią atsakymą');
    }
    return rawText;
  }

  const error = new Error('Gemini HTTP 503: Service Unavailable');
  error.status = 503;
  throw error;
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

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      error: 'Serveris dar neturi GEMINI_API_KEY rakto. Pridėkite jį Vercel projekto nustatymuose.',
    });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const text = String(body.text || '').trim().slice(0, 2000);
  if (!text) {
    return res.status(400).json({ ok: false, error: 'Nepateiktas tekstas arba balso įrašas.' });
  }

  const todayDate = String(body.todayDate || '2027-01-01').slice(0, 10);
  const selectedDate = String(body.selectedDate || todayDate).slice(0, 10);
  const defaultScope = body.viewMode === 'musu' ? 'bendras' : 'as';
  const partnerName = String(body.partnerName || 'Partneris').slice(0, 40);
  const existingHabits = Array.isArray(body.existingHabits) ? body.existingHabits.slice(0, 20) : [];
  const existingTodayTasks = Array.isArray(body.existingTodayTasks) ? body.existingTodayTasks.slice(0, 30) : [];

  const userPrompt = [
    `Kontekstas:`,
    `- Šiandienos data (todayDate): ${todayDate}`,
    `- Šiuo metu atidaryta data (selectedDate): ${selectedDate}`,
    `- Numatytasis scope: ${defaultScope}`,
    `- Partnerio vardas: ${partnerName}`,
    existingHabits.length > 0
      ? `- Esami įpročiai: ${JSON.stringify(existingHabits)}`
      : `- Esami įpročiai: []`,
    existingTodayTasks.length > 0
      ? `- Šiandienos užduotys: ${JSON.stringify(existingTodayTasks)}`
      : `- Šiandienos užduotys: []`,
    ``,
    `Vartotojo prašymas:`,
    text,
  ].join('\n');

  try {
    let rawJsonText = '';
    // "-latest" aliases auto-track the current model, with fallback models on 404/400/429/503.
    const models = Array.from(
      new Set(
        [
          (process.env.GEMINI_MODEL || '').trim(),
          'gemini-flash-latest',
          'gemini-flash-lite-latest',
          'gemini-2.5-flash',
          'gemini-2.5-flash-lite',
        ].filter(Boolean)
      )
    );
    let lastErr = null;
    for (let i = 0; i < models.length; i += 1) {
      const model = models[i];
      const retries = i === 0 ? RETRYABLE_503_MAX_RETRIES : 1;
      try {
        rawJsonText = await callGeminiModel(apiKey, model, userPrompt, retries);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        const status = err && typeof err.status === 'number' ? err.status : 0;
        if (![400, 404, 429, 503].includes(status)) throw err;
      }
    }
    if (lastErr) throw lastErr;

    const cleaned = rawJsonText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    const rawActions = Array.isArray(parsed.actions) ? parsed.actions.slice(0, 20) : [];
    const actions = rawActions.map((action) => {
      if (action && action.type === 'send_partner_ping' && typeof action.message === 'string') {
        return { ...action, message: action.message.replace(/⏰/g, '').trim() };
      }
      return action;
    });
    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : actions.length > 0
          ? `Paruošta veiksmų: ${actions.length}`
          : 'Nepavyko atpažinti konkretaus veiksmo.';

    return res.status(200).json({ ok: true, summary, actions });
  } catch (err) {
    console.error('voice-assistant error:', err);
    const detail = err instanceof Error ? err.message : String(err);
    const statusCode = err && err.status === 503 ? 503 : 500;
    return res.status(statusCode).json({
      ok: false,
      error: `Nepavyko apdoroti užklausos su Gemini (${detail.slice(0, 160)}).`,
    });
  }
}
