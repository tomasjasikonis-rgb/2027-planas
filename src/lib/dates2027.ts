export const YEAR = 2027;
export const MIN_DATE_KEY = '2026-12-21';
export const MAX_DATE_KEY = '2027-12-31';

export const MONTHS_LT = [
  'Sausis',
  'Vasaris',
  'Kovas',
  'Balandis',
  'Gegužė',
  'Birželis',
  'Liepa',
  'Rugpjūtis',
  'Rugsėjis',
  'Spalis',
  'Lapkritis',
  'Gruodis',
] as const;

export const MONTHS_GENITIVE_LT = [
  'sausio',
  'vasario',
  'kovo',
  'balandžio',
  'gegužės',
  'birželio',
  'liepos',
  'rugpjūčio',
  'rugsėjo',
  'spalio',
  'lapkričio',
  'gruodžio',
] as const;

export const MONTHS_SHORT_LT = [
  'Sau',
  'Vas',
  'Kov',
  'Bal',
  'Geg',
  'Bir',
  'Lie',
  'Rgp',
  'Rgs',
  'Spa',
  'Lap',
  'Grd',
] as const;

export const WEEKDAYS_SHORT_LT = ['Pr', 'An', 'Tr', 'Kt', 'Pn', 'Št', 'Sk'] as const;

export const WEEKDAYS_FULL_LT = [
  'Pirmadienis',
  'Antradienis',
  'Trečiadienis',
  'Ketvirtadienis',
  'Penktadienis',
  'Šeštadienis',
  'Sekmadienis',
] as const;

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateKey(year: number, month1: number, day: number): string {
  return `${year}-${pad2(month1)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateKey.split('-').map(Number);
  return { year: y || YEAR, month: m || 1, day: d || 1 };
}

export function dateKeyToDate(dateKey: string): Date {
  const { year, month, day } = parseDateKey(dateKey);
  return new Date(year, month - 1, day, 12, 0, 0);
}

export function dateToDateKey(date: Date): string {
  return toDateKey(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** Grąžina savaitės dienos indeksą, kur 0 = Pirmadienis ... 6 = Sekmadienis */
export function getMondayWeekdayIndex(dateKey: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  const jsDay = dateKeyToDate(dateKey).getDay(); // 0 = Sk, 1 = Pr ... 6 = Št
  return ((jsDay + 6) % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

export function addDays(dateKey: string, delta: number): string {
  const d = dateKeyToDate(dateKey);
  d.setDate(d.getDate() + delta);
  const next = dateToDateKey(d);
  if (next < MIN_DATE_KEY) return MIN_DATE_KEY;
  if (next > MAX_DATE_KEY) return MAX_DATE_KEY;
  return next;
}

export function getDaysInMonth(month1: number, year: number = YEAR): number {
  return new Date(year, month1, 0).getDate();
}

export function getAll2027Dates(): string[] {
  const dates: string[] = [];
  for (let m = 1; m <= 12; m++) {
    const dim = getDaysInMonth(m);
    for (let d = 1; d <= dim; d++) {
      dates.push(toDateKey(YEAR, m, d));
    }
  }
  return dates;
}

export function getDayOfYear(dateKey: string): number {
  const { month, day } = parseDateKey(dateKey);
  let total = day;
  for (let m = 1; m < month; m++) {
    total += getDaysInMonth(m);
  }
  return total;
}

export function getQuarterFromDate(dateKey: string): 1 | 2 | 3 | 4 {
  const { month } = parseDateKey(dateKey);
  if (month <= 3) return 1;
  if (month <= 6) return 2;
  if (month <= 9) return 3;
  return 4;
}

/**
 * Grąžina tikrąją šiandienos datą (pvz., 2026-12-21 ir tolyn per visus 2027 m.).
 */
export function getDefault2027Today(): string {
  const nowKey = dateToDateKey(new Date());
  if (nowKey < MIN_DATE_KEY) return MIN_DATE_KEY;
  if (nowKey > MAX_DATE_KEY) return MAX_DATE_KEY;
  return nowKey;
}

export function isActual2027Now(): boolean {
  return new Date().getFullYear() === YEAR;
}

export function formatLithuanianDate(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  const weekday = WEEKDAYS_FULL_LT[getMondayWeekdayIndex(dateKey)];
  return `${year} m. ${MONTHS_GENITIVE_LT[month - 1]} ${day} d., ${weekday.toLowerCase()}`;
}

export function formatShortLithuanianDate(dateKey: string): string {
  const { month, day } = parseDateKey(dateKey);
  return `${MONTHS_SHORT_LT[month - 1]} ${day}`;
}

export function formatMonthDayLong(dateKey: string): string {
  const { month, day } = parseDateKey(dateKey);
  return `${MONTHS_GENITIVE_LT[month - 1]} ${day} d.`;
}

/**
 * Visos 2027 m. savaitės nuo pirmadienio iki sekmadienio.
 * 2027-01-01 yra penktadienis, todėl 1-oji savaitė (2027-W01) apima 2026-12-28..2027-01-03,
 * o 52-oji savaitė – 2027-12-27..2028-01-02.
 */
export interface WeekInfo {
  weekNumber: number;
  weekKey: string;
  mondayDate: Date;
  days: {
    dayIndex: 0 | 1 | 2 | 3 | 4 | 5 | 6;
    date: Date;
    dateKey: string;
    in2027: boolean;
    labelShort: string;
  }[];
  rangeLabel: string;
}

export function getAll2027Weeks(): WeekInfo[] {
  const weeks: WeekInfo[] = [];

  // Pradedame tiksliai nuo šios savaitės pirmadienio (2026-12-21 – 2026-12-27), be senų praeities savaičių
  const decStartMonday = new Date(2026, 11, 21, 12, 0, 0);
  {
    const monday = new Date(decStartMonday);
    const days = Array.from({ length: 7 }, (_, dIdx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + dIdx);
      const dk = dateToDateKey(d);
      return {
        dayIndex: dIdx as 0 | 1 | 2 | 3 | 4 | 5 | 6,
        date: d,
        dateKey: dk,
        in2027: d.getFullYear() === YEAR,
        labelShort: `${MONTHS_SHORT_LT[d.getMonth()]} ${d.getDate()}`,
      };
    });
    weeks.push({
      weekNumber: 52,
      weekKey: '2026-W52',
      mondayDate: monday,
      days,
      rangeLabel: `${days[0].labelShort} – ${days[6].labelShort}`,
    });
  }

  // 2027-01-01 yra penktadienis -> tos savaitės pirmadienis yra 2026-12-28
  const startMonday = new Date(2026, 11, 28, 12, 0, 0);

  for (let w = 1; w <= 53; w++) {
    const monday = new Date(startMonday);
    monday.setDate(startMonday.getDate() + (w - 1) * 7);
    if (monday.getFullYear() > YEAR) break;

    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dk = dateToDateKey(d);
      return {
        dayIndex: i as 0 | 1 | 2 | 3 | 4 | 5 | 6,
        date: d,
        dateKey: dk,
        in2027: d.getFullYear() === YEAR,
        labelShort: `${MONTHS_SHORT_LT[d.getMonth()]} ${d.getDate()}`,
      };
    });

    const first = days[0];
    const last = days[6];
    const rangeLabel = `${first.labelShort} – ${last.labelShort}`;
    weeks.push({
      weekNumber: w,
      weekKey: `${YEAR}-W${pad2(w)}`,
      mondayDate: monday,
      days,
      rangeLabel,
    });
  }
  return weeks;
}

export const WEEKS_2027 = getAll2027Weeks();

export function getWeekKeyForDate(dateKey: string): string {
  const found = WEEKS_2027.find((w) => w.days.some((d) => d.dateKey === dateKey));
  return found ? found.weekKey : WEEKS_2027[0].weekKey;
}

export function getWeekByKey(weekKey: string): WeekInfo {
  return WEEKS_2027.find((w) => w.weekKey === weekKey) ?? WEEKS_2027[0];
}
