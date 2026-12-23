/**
 * Prideda užduoties priminimą į telefono kalendorių su garsiniu perspėjimu:
 * - Android įrenginiuose atidaro tiesiai „Google Calendar“ kūrimo langą (1 paspaudimas „Išsaugoti“);
 * - iPhone / iPad / Mac įrenginiuose sugeneruoja standartinį .ics failą su VALARM,
 *   kurį Apple Calendar atidaro tiesiai su mygtuku „Pridėti“ ir patikimu garsiniu priminimu.
 */

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatDateTimeParts(dateKey: string, timeHHMM: string, durationMinutes = 30) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  const start = new Date(y, (m || 1) - 1, d || 1, Number.isFinite(hh) ? hh : 9, Number.isFinite(mm) ? mm : 0, 0);
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

  const fmtLocal = (dt: Date) =>
    `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}T${String(
      dt.getHours()
    ).padStart(2, '0')}${String(dt.getMinutes()).padStart(2, '0')}00`;

  return { startStr: fmtLocal(start), endStr: fmtLocal(end) };
}

export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent);
}

export function downloadIcsReminder(payload: { title: string; dateKey: string; timeHHMM: string; notes?: string }) {
  const { startStr, endStr } = formatDateTimeParts(payload.dateKey, payload.timeHHMM, 30);
  const uid = `aiskumas-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@aiskumometai.app`;
  const summary = escapeIcsText(payload.title);
  const description = escapeIcsText(payload.notes || 'Priminimas iš „Aiškumo Metai 2027“');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Aiskumo Metai 2027//LT',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${startStr}`,
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:-PT10M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `priminimas-${payload.dateKey}-${payload.timeHHMM.replace(':', '')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function addTaskToPhoneCalendar(payload: { title: string; dateKey: string; timeHHMM: string; notes?: string }) {
  if (isAndroidDevice()) {
    const { startStr, endStr } = formatDateTimeParts(payload.dateKey, payload.timeHHMM, 30);
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: payload.title,
      dates: `${startStr}/${endStr}`,
      details: payload.notes || 'Priminimas iš „Aiškumo Metai 2027“',
    });
    const gcalUrl = `https://calendar.google.com/calendar/render?${params.toString()}`;
    window.open(gcalUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  downloadIcsReminder(payload);
}

/**
 * Švelnus naršyklės / telefono pranešimas (Notification API) + vibracija,
 * jei vartotojas įjungė pranešimus.
 */
export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function showLocalPhoneNotification(
  title: string,
  body: string,
  options?: { urgent?: boolean; tag?: string }
) {
  const isUrgent = Boolean(options?.urgent);
  const vibratePattern = isUrgent ? [450, 120, 450, 120, 450, 120, 600] : [260, 100, 260, 100, 340];
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(vibratePattern);
    } catch {
      // ignore
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const tag = options?.tag || `aiskumas-${Date.now()}`;
  const notifOpts: NotificationOptions & { vibrate?: number[]; renotify?: boolean } = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag,
    renotify: !options?.tag,
    requireInteraction: true,
    silent: false,
    vibrate: vibratePattern,
  };

  try {
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.ready.then((reg) => {
        reg.showNotification(title, notifOpts);
      });
    } else {
      new Notification(title, { body, icon: '/pwa-192x192.png', tag });
    }
  } catch {
    // ignore
  }
}
