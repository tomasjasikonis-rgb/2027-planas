import * as webpushModule from 'web-push';

const webpush = webpushModule.default ?? webpushModule;

const DEFAULT_PROJECT_ID = 'planeris-a8e96';
const DEFAULT_ROOM = 'SPRENDIMAI';
const DEFAULT_TIMEZONE = 'Europe/Vilnius';
const MATCH_WINDOW_MINUTES = 1;
const NUDGE_WINDOW_MINUTES = 2;
const SENT_RETENTION_MS = 72 * 60 * 60 * 1000;
const warmSentCache = new Map();

function getPeriodicSettingsForRole(appData, role) {
  const raw = appData?.periodicReminderByPerson?.[role];
  const interval = raw?.intervalHours;
  const startHour =
    typeof raw?.startHour === 'number' && Number.isFinite(raw.startHour)
      ? Math.max(0, Math.min(23, Math.floor(raw.startHour)))
      : 9;
  const rawEnd =
    typeof raw?.endHour === 'number' && Number.isFinite(raw.endHour)
      ? Math.max(0, Math.min(23, Math.floor(raw.endHour)))
      : 21;
  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : true,
    intervalHours: interval === 1 || interval === 2 || interval === 3 || interval === 4 ? interval : 2,
    startHour,
    endHour: Math.max(startHour, rawEnd),
    filter: raw?.filter === 'all' ? 'all' : 'important',
  };
}

function findMatchedPeriodicSlot(settings, minutesOfDay) {
  if (!settings.enabled) return null;
  for (let h = settings.startHour; h <= settings.endHour; h += settings.intervalHours) {
    const slotMin = h * 60;
    const diff = minutesOfDay - slotMin;
    if (diff >= 0 && diff <= NUDGE_WINDOW_MINUTES) {
      return `${String(h).padStart(2, '0')}:00`;
    }
  }
  return null;
}

function buildTaskReminderTitle(task, timeStr) {
  const prefix =
    task?.priority === 'skubu'
      ? '⏰ 🔴 LABAI SKUBU'
      : task?.priority === 'butina'
        ? '⏰ Būtina'
        : '⏰ Priminimas';
  const scopeHint = task?.scope === 'bendras' ? ' · Mūsų' : '';
  return `${prefix} · ${timeStr}${scopeHint}`;
}

function formatNudgeTitle(count, importantOnly) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return importantOnly ? `📋 Liko ${count} svarbus darbas` : `📋 Liko ${count} nepadarytas darbas`;
  }
  if (mod10 >= 2 && mod10 <= 9 && (mod100 < 10 || mod100 >= 20)) {
    return importantOnly ? `📋 Liko ${count} svarbūs darbai` : `📋 Liko ${count} nepadaryti darbai`;
  }
  return importantOnly ? `📋 Liko ${count} svarbių darbų` : `📋 Liko ${count} nepadarytų darbų`;
}

function formatNudgeBody(tasks) {
  const rank = (p) => (p === 'skubu' ? 0 : p === 'butina' ? 1 : 2);
  const sorted = [...tasks].sort((a, b) => rank(a.priority) - rank(b.priority));
  const preview = sorted.slice(0, 3).map((t) => {
    const icon = t.priority === 'skubu' ? '🔴 ' : t.priority === 'butina' ? '⚡ ' : '• ';
    // Niekada neįtraukiame ⏰ ženklo į paprastus periodinius pranešimus, kad neaktyvuotų MacroDroid žadintuvo
    const cleanText = String(t.text || '').replace(/⏰/g, '').trim();
    return `${icon}${cleanText}`;
  });
  const extra = sorted.length > 3 ? ` (+${sorted.length - 3})` : '';
  return `${preview.join(' · ')}${extra}`.slice(0, 240);
}

const ALLOWED_PUSH_HOSTS = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'web.push.apple.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
];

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

function getLocalNowParts(timeZone = DEFAULT_TIMEZONE, now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const map = {};
  for (const part of formatter.formatToParts(now)) {
    map[part.type] = part.value;
  }
  const hour = map.hour === '24' ? '00' : map.hour;
  const minute = map.minute;
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    hhmm: `${hour}:${minute}`,
    minutesOfDay: Number(hour) * 60 + Number(minute),
  };
}

function parseReminderMinutes(raw) {
  if (typeof raw !== 'string') return null;
  const match = raw.trim().match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function sanitizeRoomCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 40);
}

function firestoreDocUrl(projectId, docId) {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/rooms/${encodeURIComponent(docId)}`;
}

function pruneExpiredPushSubscriptions(appData, expiredEndpoints) {
  if (!appData || typeof appData !== 'object' || !expiredEndpoints || expiredEndpoints.size === 0) {
    return { nextData: appData, removedCount: 0 };
  }
  const subs = appData.pushSubscriptions;
  if (!subs || typeof subs !== 'object') {
    return { nextData: appData, removedCount: 0 };
  }

  let removedCount = 0;
  const nextSubs = { ...subs };
  for (const role of ['as', 'partneris']) {
    if (!Array.isArray(subs[role])) continue;
    const filtered = subs[role].filter((item) => {
      if (item && typeof item.endpoint === 'string' && expiredEndpoints.has(item.endpoint)) {
        removedCount += 1;
        return false;
      }
      return true;
    });
    nextSubs[role] = filtered;
  }

  if (removedCount === 0) {
    return { nextData: appData, removedCount: 0 };
  }

  return {
    nextData: { ...appData, pushSubscriptions: nextSubs },
    removedCount,
  };
}

async function readRoomEnvelope(projectId, roomCode) {
  const response = await fetch(firestoreDocUrl(projectId, roomCode), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Firestore read failed (${response.status})`);
  }
  const doc = await response.json();
  const payloadStr = doc?.fields?.payload?.stringValue;
  if (typeof payloadStr !== 'string') return null;
  return {
    schemaVersion: doc?.fields?.schemaVersion?.integerValue || '1',
    updatedBy: doc?.fields?.updatedBy?.stringValue || 'as',
    data: JSON.parse(payloadStr),
  };
}

async function readRoomPayload(projectId, roomCode) {
  const env = await readRoomEnvelope(projectId, roomCode);
  return env ? env.data : null;
}

async function writeRoomPayload(projectId, roomCode, nextData, envelope) {
  const response = await fetch(firestoreDocUrl(projectId, roomCode), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        schemaVersion: { integerValue: String(envelope?.schemaVersion || '1') },
        updatedAt: { stringValue: new Date().toISOString() },
        updatedBy: { stringValue: envelope?.updatedBy === 'partneris' ? 'partneris' : 'as' },
        payload: { stringValue: JSON.stringify(nextData) },
      },
    }),
  });
  if (!response.ok) {
    throw new Error(`Firestore room write failed (${response.status})`);
  }
}

async function readSentLog(projectId, logDocId) {
  const response = await fetch(firestoreDocUrl(projectId, logDocId), {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (response.status === 404) return {};
  if (!response.ok) return {};
  try {
    const doc = await response.json();
    const raw = doc?.fields?.payload?.stringValue ?? doc?.fields?.sentJson?.stringValue;
    if (typeof raw !== 'string') return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeSentLog(projectId, logDocId, sentMap) {
  const cutoff = Date.now() - SENT_RETENTION_MS;
  const pruned = {};
  for (const [key, ts] of Object.entries(sentMap)) {
    if (typeof ts === 'number' && ts >= cutoff) {
      pruned[key] = ts;
    }
  }
  const response = await fetch(firestoreDocUrl(projectId, logDocId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        schemaVersion: { integerValue: '1' },
        updatedAt: { stringValue: new Date().toISOString() },
        updatedBy: { stringValue: 'as' },
        payload: { stringValue: JSON.stringify(pruned) },
      },
    }),
  });
  if (!response.ok) {
    throw new Error(`Firestore log write failed (${response.status})`);
  }
}

function collectValidSubs(subsList) {
  const seen = new Set();
  const out = [];
  for (const s of Array.isArray(subsList) ? subsList : []) {
    if (
      s &&
      isValidPushEndpoint(s.endpoint) &&
      s.keys &&
      typeof s.keys.p256dh === 'string' &&
      typeof s.keys.auth === 'string' &&
      !seen.has(s.endpoint)
    ) {
      seen.add(s.endpoint);
      out.push(s);
    }
  }
  return out;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const configuredSecret = (process.env.PUSH_API_SECRET || '').trim();
  if (configuredSecret) {
    const querySecret = typeof req.query?.secret === 'string' ? req.query.secret.trim() : '';
    const headerSecret = String(req.headers['x-push-secret'] || '').trim();
    const authHeader = String(req.headers.authorization || '').trim();
    const bearerSecret = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
    const provided = headerSecret || querySecret || bearerSecret;
    if (provided !== configuredSecret) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
  }

  const vapidPublicKey = (process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || '').trim();
  const vapidPrivateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const vapidSubject = (process.env.VAPID_SUBJECT || 'mailto:tomas.jasikonis@gmail.com').trim();

  if (!vapidPublicKey || !vapidPrivateKey) {
    return res.status(500).json({ ok: false, error: 'VAPID keys are not configured on the server' });
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID).trim();
  const rawRoom =
    (typeof req.query?.room === 'string' && req.query.room) ||
    process.env.REMINDER_ROOM ||
    DEFAULT_ROOM;
  const roomCode = sanitizeRoomCode(rawRoom);
  if (!roomCode) {
    return res.status(400).json({ ok: false, error: 'Invalid room code' });
  }

  const timeZone =
    (typeof req.query?.tz === 'string' && req.query.tz.trim()) ||
    process.env.REMINDER_TIMEZONE ||
    DEFAULT_TIMEZONE;

  const nowParts = getLocalNowParts(timeZone);
  const logDocId = `${roomCode.slice(0, 28)}__REMINDERS`;

  try {
    const appData = await readRoomPayload(projectId, roomCode);
    if (!appData || typeof appData !== 'object') {
      return res.status(200).json({
        ok: true,
        room: roomCode,
        dateKey: nowParts.dateKey,
        hhmm: nowParts.hhmm,
        foundRoom: false,
        triggeredCount: 0,
        sentNotifications: 0,
      });
    }

    const dayTasks = Array.isArray(appData.days?.[nowParts.dateKey]?.tasks)
      ? appData.days[nowParts.dateKey].tasks
      : [];

    const dueTasks = dayTasks.filter((task) => {
      if (!task || task.done || !task.id || !task.text) return false;
      const taskMin = parseReminderMinutes(task.reminderTime);
      if (taskMin === null) return false;
      const diff = nowParts.minutesOfDay - taskMin;
      return diff >= 0 && diff <= MATCH_WINDOW_MINUTES;
    });

    const subsByRole = {
      as: collectValidSubs(appData.pushSubscriptions?.as),
      partneris: collectValidSubs(appData.pushSubscriptions?.partneris),
    };

    const dueNudges = [];
    for (const role of ['as', 'partneris']) {
      if (subsByRole[role].length === 0) continue;
      const settings = getPeriodicSettingsForRole(appData, role);
      const slotHHMM = findMatchedPeriodicSlot(settings, nowParts.minutesOfDay);
      if (!slotHHMM) continue;

      const pendingForRole = dayTasks.filter((task) => {
        if (!task || task.done || !task.text) return false;
        const belongs = task.scope === 'bendras' || (task.scope === 'as' && task.owner === role);
        if (!belongs) return false;
        if (settings.filter === 'important') {
          return task.priority === 'butina' || task.priority === 'skubu';
        }
        return true;
      });

      if (pendingForRole.length > 0) {
        dueNudges.push({ role, slotHHMM, settings, tasks: pendingForRole });
      }
    }

    if (dueTasks.length === 0 && dueNudges.length === 0) {
      return res.status(200).json({
        ok: true,
        room: roomCode,
        dateKey: nowParts.dateKey,
        hhmm: nowParts.hhmm,
        checkedTasks: dayTasks.length,
        triggeredCount: 0,
        nudgeCount: 0,
        sentNotifications: 0,
      });
    }

    const sentMap = await readSentLog(projectId, logDocId);
    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    const subsAs = subsByRole.as;
    const subsPartner = subsByRole.partneris;

    let triggeredCount = 0;
    let nudgeCount = 0;
    let sentNotifications = 0;
    let failedNotifications = 0;
    let logChanged = false;
    const expiredEndpoints = new Set();

    for (const task of dueTasks) {
      const timeStr = String(task.reminderTime).trim();
      const dedupKey = `${nowParts.dateKey}|${task.id}|${timeStr}`;
      if (sentMap[dedupKey] || warmSentCache.has(dedupKey)) continue;

      const targetSubs =
        task.scope === 'bendras'
          ? collectValidSubs([...subsAs, ...subsPartner])
          : task.owner === 'partneris'
            ? subsPartner
            : subsAs;

      if (targetSubs.length === 0) continue;

      const title = buildTaskReminderTitle(task, timeStr);
      const body = String(task.text).trim().slice(0, 240);
      const tag = `task-rem-${nowParts.dateKey}-${task.id}-${timeStr}`;

      const payload = JSON.stringify({
        title,
        body,
        url: '/',
        tag,
        urgent: true,
      });

      const results = await Promise.allSettled(
        targetSubs.map((sub) =>
          webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
            payload,
            { TTL: 3600, urgency: 'high' }
          )
        )
      );

      let taskSent = 0;
      results.forEach((r, idx) => {
        if (r.status === 'fulfilled') {
          taskSent += 1;
          sentNotifications += 1;
        } else {
          failedNotifications += 1;
          const statusCode = r.reason && r.reason.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            expiredEndpoints.add(targetSubs[idx].endpoint);
          }
        }
      });

      if (taskSent > 0) {
        const nowMs = Date.now();
        sentMap[dedupKey] = nowMs;
        warmSentCache.set(dedupKey, nowMs);
        logChanged = true;
        triggeredCount += 1;
      }
    }

    for (const nudge of dueNudges) {
      const dedupKey = `nudge|${nowParts.dateKey}|${nudge.role}|${nudge.slotHHMM}`;
      if (sentMap[dedupKey] || warmSentCache.has(dedupKey)) continue;

      const targetSubs = subsByRole[nudge.role];
      if (!targetSubs || targetSubs.length === 0) continue;

      const title = formatNudgeTitle(nudge.tasks.length, nudge.settings.filter === 'important');
      const body = formatNudgeBody(nudge.tasks);
      const payload = JSON.stringify({
        title,
        body,
        url: '/',
        tag: `nudge-${nudge.role}`,
        urgent: false,
      });

      const results = await Promise.allSettled(
        targetSubs.map((sub) =>
          webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
            payload,
            { TTL: 3600, urgency: 'normal' }
          )
        )
      );

      let roleSent = 0;
      results.forEach((r, idx) => {
        if (r.status === 'fulfilled') {
          roleSent += 1;
          sentNotifications += 1;
        } else {
          failedNotifications += 1;
          const statusCode = r.reason && r.reason.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            expiredEndpoints.add(targetSubs[idx].endpoint);
          }
        }
      });

      if (roleSent > 0) {
        const nowMs = Date.now();
        sentMap[dedupKey] = nowMs;
        warmSentCache.set(dedupKey, nowMs);
        logChanged = true;
        nudgeCount += 1;
      }
    }

    let prunedSubscriptions = 0;
    if (expiredEndpoints.size > 0) {
      try {
        const latestEnvelope = await readRoomEnvelope(projectId, roomCode);
        if (latestEnvelope && latestEnvelope.data) {
          const { nextData, removedCount } = pruneExpiredPushSubscriptions(
            latestEnvelope.data,
            expiredEndpoints
          );
          if (removedCount > 0) {
            await writeRoomPayload(projectId, roomCode, nextData, latestEnvelope);
            prunedSubscriptions = removedCount;
          }
        }
      } catch {
        // Neleidžiame prenumeratų išvalymo klaidai sustabdyti priminimų atsakymo
      }
    }

    let logSaved = true;
    if (logChanged) {
      try {
        await writeSentLog(projectId, logDocId, sentMap);
      } catch {
        logSaved = false;
      }
    }

    return res.status(200).json({
      ok: true,
      room: roomCode,
      dateKey: nowParts.dateKey,
      hhmm: nowParts.hhmm,
      checkedTasks: dayTasks.length,
      triggeredCount,
      nudgeCount,
      sentNotifications,
      failedNotifications,
      prunedSubscriptions,
      logSaved,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected server error',
    });
  }
}

export {
  buildTaskReminderTitle,
  findMatchedPeriodicSlot,
  formatNudgeBody,
  formatNudgeTitle,
  getPeriodicSettingsForRole,
  parseReminderMinutes,
  pruneExpiredPushSubscriptions,
};
