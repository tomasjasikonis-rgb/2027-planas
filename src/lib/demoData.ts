import {
  AppData,
  DailyHabit,
  DailyQuote,
  DayRecord,
  LifeAreaId,
  MonthPlan,
  MountainPlan,
  PersonRole,
  TrackerSettings,
} from '../types';
import { getAll2027Dates, getDefault2027Today, getWeekKeyForDate } from './dates2027';

export const LIFE_AREAS: { id: LifeAreaId; label: string; shortLabel: string; hint: string }[] = [
  { id: 'sveikata', label: 'Sveikata ir kūnas', shortLabel: 'Sveikata', hint: 'Miegas, judesio džiaugsmas, lengvumas kūne' },
  { id: 'santykiai', label: 'Santykiai ir artumas', shortLabel: 'Santykiai', hint: 'Ryšys su partneriu, šeima ir artimais draugais' },
  { id: 'karjera', label: 'Karjera ir prasmė', shortLabel: 'Prasmė', hint: 'Prasminga veikla, darbinė ramybė ir kryptis' },
  { id: 'finansai', label: 'Finansinis saugumas', shortLabel: 'Finansai', hint: 'Aiškus biudžetas, rezervas ir ramus požiūris' },
  { id: 'kuryba', label: 'Kūryba ir augimas', shortLabel: 'Kūryba', hint: 'Smalsumas, knygos, kūrybiniai projektai' },
  { id: 'poilsis', label: 'Poilsis ir džiaugsmas', shortLabel: 'Poilsis', hint: 'Lėtas laikas, kelionės, žaismingumas' },
  { id: 'aplinka', label: 'Aplinka ir namai', shortLabel: 'Namai', hint: 'Jauki, tvarkinga, įkvepianti kasdienė erdvė' },
  { id: 'ramybe', label: 'Vidinė ramybė', shortLabel: 'Ramybė', hint: 'Aiškios mintys, ribos ir sąmoningas buvimas' },
];

export const DEFAULT_HABITS: DailyHabit[] = [
  { id: 'hab-1', title: 'Ryto mankšta ir ritualas', scope: 'as', owner: 'as', streakDays: 14 },
  { id: 'hab-2', title: 'Vanduo (2L)', scope: 'as', owner: 'as', isWater: true, waterTargetL: 2 },
  { id: 'hab-3', title: 'Pusvalandis knygai', scope: 'as', owner: 'as', streakDays: 6 },
  { id: 'hab-4', title: 'Vakaro pasivaikščiojimas', scope: 'bendras', owner: 'as', streakDays: 9 },
];

export const DEFAULT_CUSTOM_QUOTES: DailyQuote[] = [
  {
    id: 'qt-1',
    text: 'Mažos pergalės kasdien kuria didelius pokyčius. Šiandien dėmesys ramybei.',
    author: 'Mūsų kasdienis įkvėpimas',
    scope: 'bendras',
    owner: 'as',
  },
  {
    id: 'qt-2',
    text: 'Ne kiekviena diena turi būti greita – svarbu, kad ji turėtų aiškią kryptį.',
    author: 'Mano užrašas',
    scope: 'as',
    owner: 'as',
  },
];

export const DEFAULT_TRACKER_SETTINGS: TrackerSettings = {
  water: true,
  sleep: true,
  supplements: true,
  waterGoal: 8,
  supplementList: ['Vitaminas D3', 'Magnis', 'Omega-3'],
};

function makeScenicCardDataUrl(
  topColor: string,
  midColor: string,
  bottomColor: string,
  accentColor: string,
  scene: 'sea' | 'forest' | 'tea' | 'mountain' | 'blossom' | 'meadow'
): string {
  let shapes = '';
  if (scene === 'sea') {
    shapes = `
      <circle cx="290" cy="78" r="34" fill="${accentColor}" opacity="0.88"/>
      <path d="M0 158 Q90 140 180 156 T360 152 L360 240 L0 240 Z" fill="${bottomColor}" opacity="0.9"/>
      <path d="M0 176 Q110 164 210 180 T360 172 L360 240 L0 240 Z" fill="#0d131d" opacity="0.55"/>
      <line x1="255" y1="168" x2="325" y2="168" stroke="${accentColor}" stroke-width="2" opacity="0.55"/>
    `;
  } else if (scene === 'forest') {
    shapes = `
      <circle cx="96" cy="70" r="28" fill="${accentColor}" opacity="0.82"/>
      <path d="M0 175 L55 112 L105 175 Z" fill="#182624" opacity="0.8"/>
      <path d="M68 185 L138 96 L208 185 Z" fill="#13201f" opacity="0.9"/>
      <path d="M168 185 L238 118 L308 185 Z" fill="#182725" opacity="0.85"/>
      <rect x="0" y="176" width="360" height="64" fill="#0e1717"/>
    `;
  } else if (scene === 'tea') {
    shapes = `
      <circle cx="180" cy="112" r="56" fill="${accentColor}" opacity="0.22"/>
      <path d="M134 128 h92 v34 a30 30 0 0 1 -30 30 h-32 a30 30 0 0 1 -30 -30 z" fill="${accentColor}" opacity="0.85"/>
      <path d="M226 138 h14 a14 14 0 0 1 0 28 h-14" fill="none" stroke="${accentColor}" stroke-width="5" opacity="0.85"/>
    `;
  } else if (scene === 'mountain') {
    shapes = `
      <circle cx="272" cy="64" r="22" fill="${accentColor}" opacity="0.85"/>
      <path d="M0 200 L110 88 L205 182 L278 112 L360 200 L360 240 L0 240 Z" fill="${bottomColor}" opacity="0.9"/>
      <path d="M110 88 L138 118 L118 114 L104 124 L90 112 Z" fill="#f7f2e7" opacity="0.78"/>
    `;
  } else if (scene === 'blossom') {
    shapes = `
      <path d="M0 165 Q120 115 245 128 T360 95" fill="none" stroke="#3a2833" stroke-width="5" opacity="0.75"/>
      <circle cx="115" cy="126" r="14" fill="${accentColor}" opacity="0.82"/>
      <circle cx="205" cy="124" r="16" fill="${accentColor}" opacity="0.78"/>
      <circle cx="312" cy="100" r="15" fill="${accentColor}" opacity="0.85"/>
    `;
  } else {
    shapes = `
      <circle cx="95" cy="82" r="30" fill="${accentColor}" opacity="0.86"/>
      <path d="M0 166 Q95 138 190 160 T360 148 L360 240 L0 240 Z" fill="${bottomColor}" opacity="0.88"/>
    `;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${topColor}"/><stop offset="55%" stop-color="${midColor}"/><stop offset="100%" stop-color="${bottomColor}"/></linearGradient></defs><rect width="360" height="240" fill="url(#g)"/>${shapes}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function createEmptyMountain(isShared: boolean): MountainPlan {
  return {
    summitTitle: isShared ? 'Mūsų 2027 m. viršūnė' : 'Mano 2027 m. viršūnė',
    summitNote: isShared
      ? 'Įrašykite bendrą metų kryptį, kuri jus abu įkvepia.'
      : 'Įrašykite asmeninę metų kryptį be spaudimo.',
    camps: [
      { quarter: 1, campName: 'I ketvirčio stovykla', periodLabel: 'Sausis – Kovas', intention: '', milestones: [] },
      { quarter: 2, campName: 'II ketvirčio stovykla', periodLabel: 'Balandis – Birželis', intention: '', milestones: [] },
      { quarter: 3, campName: 'III ketvirčio stovykla', periodLabel: 'Liepa – Rugsėjis', intention: '', milestones: [] },
      { quarter: 4, campName: 'IV ketvirčio stovykla', periodLabel: 'Spalis – Gruodis', intention: '', milestones: [] },
    ],
  };
}

function createEmptyMonths(): Record<number, MonthPlan> {
  const months: Record<number, MonthPlan> = {};
  for (let m = 1; m <= 12; m++) {
    months[m] = {
      month: m,
      intentionByPerson: { as: '', partneris: '' },
      sharedIntention: '',
      focuses: [],
      photos: [],
      retrospectiveByPerson: {
        as: { wins: '', lessons: '', carryForward: '', letGo: '', wordOfMonth: '' },
        partneris: { wins: '', lessons: '', carryForward: '', letGo: '', wordOfMonth: '' },
      },
    };
  }
  return months;
}

function createNeutralLifeWheel(): Record<LifeAreaId, number> {
  return { sveikata: 5, santykiai: 5, karjera: 5, finansai: 5, kuryba: 5, poilsis: 5, aplinka: 5, ramybe: 5 };
}

export function createEmptyAppData(): AppData {
  return {
    version: 1,
    isDemoData: false,
    updatedAt: new Date().toISOString(),
    profileNames: { as: 'Aš', partneris: 'Partneris' },
    scopeLabels: { as: 'Aš', bendras: 'Mūsų' },
    trackerSettings: {
      as: { ...DEFAULT_TRACKER_SETTINGS, supplementList: [...DEFAULT_TRACKER_SETTINGS.supplementList] },
      partneris: { ...DEFAULT_TRACKER_SETTINGS, supplementList: [...DEFAULT_TRACKER_SETTINGS.supplementList] },
    },
    days: {},
    mountain: {
      personalByPerson: { as: createEmptyMountain(false), partneris: createEmptyMountain(false) },
      shared: createEmptyMountain(true),
    },
    months: createEmptyMonths(),
    yearEvents: [],
    weeklyItems: [],
    lifeWheelByPerson: {
      as: { current: createNeutralLifeWheel(), snapshots: [] },
      partneris: { current: createNeutralLifeWheel(), snapshots: [] },
    },
    journal: [],
    lists: [],
    habits: [],
    recurringTasks: [],
    customQuotes: [],
    partnerCheersSent: {},
  };
}

export function createDemoAppData(): AppData {
  const refDate = getDefault2027Today();
  const refWeekKey = getWeekKeyForDate(refDate);
  const allDates = getAll2027Dates();
  const days: Record<string, DayRecord> = {};

  const sampleNotesAs = [
    'Lėtas rytas su juoda kava ir 20 min. skaitymo prieš atveriant kompiuterį.',
    'Pasivaikščiojimas pušyne po darbo sugrąžino minčių aiškumą.',
    'Šiandien neskubėjau – padariau mažiau, bet kokybiškiau.',
    'Jauki vakarienė namuose be ekranų. Norisi daugiau tokių vakarų.',
    'Pajutau nuovargį po pietų, tad sąmoningai atidėjau antraeilius darbus.',
    'Geras darbinis srautas pirmoje dienos pusėje, vakare – šilta vonia.',
    'Savaitgalio ramybė ir knygos puslapiai su arbata.',
  ];

  const sampleNotesPartner = [
    'Pavyko užbaigti svarbų projektą ir išeiti anksčiau pasivaikščioti.',
    'Ramus vakaras dviese – aptarėme pavasario kelionės planus.',
    'Gera energija po 8 valandų miego.',
    'Leidau sau pailsėti ir nesijausti kalta (-u) dėl nepadarytų smulkmenų.',
  ];

  const refIndex = allDates.indexOf(refDate);
  const datesToPopulate = refIndex >= 0
    ? allDates.slice(0, Math.max(refIndex, 76) + 1)
    : [refDate, ...allDates.slice(0, 77)];

  for (let i = 0; i < datesToPopulate.length; i++) {
    const dk = datesToPopulate[i];
    const isToday = dk === refDate;
    const isSunday = i % 7 === 2;
    const isRestAs = !isToday && (isSunday && i % 14 === 2 ? true : i % 11 === 4);
    const isRestPartner = !isToday && (isSunday && i % 14 === 9 ? true : i % 13 === 5);
    const isQuietAs = !isToday && !isRestAs && i % 9 === 7;
    const isQuietPartner = !isToday && !isRestPartner && i % 8 === 6;

    const moodAs = isQuietAs ? null : isRestAs ? (i % 2 === 0 ? 4 : 5) : [3, 4, 4, 5, 3, 4, 5][i % 7];
    const prevWasRest = i > 0 && days[allDates[i - 1]]?.byPerson.as.isRestDay;
    const energyAs = isQuietAs ? null : prevWasRest ? 5 : isRestAs ? 3 : [3, 4, 3, 4, 4, 5, 3][(i + 2) % 7];
    const sleepAs = isQuietAs ? null : isRestAs ? 8.5 : prevWasRest ? 8.0 : [6.5, 7.5, 7.0, 8.0, 7.5, 8.5, 6.5][i % 7];
    const moodPartner = isQuietPartner ? null : [4, 4, 5, 3, 4, 5, 4][(i + 1) % 7];
    const energyPartner = isQuietPartner ? null : [4, 3, 4, 4, 5, 3, 4][(i + 3) % 7];

    days[dk] = {
      date: dk,
      byPerson: {
        as: {
          isRestDay: isRestAs,
          mood: isToday ? 4 : moodAs,
          energy: isToday ? 4 : energyAs,
          note: isToday
            ? 'Rami pavasario nuotaika. Norisi išlaikyti lengvą ritmą ir vakare pasimėgauti arbata.'
            : isRestAs
              ? 'Sąmoninga poilsio diena – be planų ir be skubėjimo.'
              : isQuietAs
                ? ''
                : sampleNotesAs[i % sampleNotesAs.length],
          focuses: isToday
            ? [
                { id: `f-as-${dk}-1`, text: 'Užbaigti finansų auditą be skubėjimo', done: true, owner: 'as' },
                { id: `f-as-${dk}-2`, text: 'Aptarti savaitgalio planus su partnere', done: false, owner: 'as' },
              ]
            : isQuietAs || isRestAs
              ? []
              : [
                  { id: `f-as-${dk}-1`, text: 'Pagrindinis dienos darbas su giliu susikaupimu', done: true, owner: 'as' },
                  { id: `f-as-${dk}-2`, text: '30 min. skaitymo arba kūrybinės pauzės', done: i % 3 !== 0, owner: 'as' },
                ],
          habitsDone: isToday
            ? { 'hab-1': true, 'hab-2': false, 'hab-3': false, 'hab-4': true }
            : isQuietAs
              ? {}
              : { 'hab-1': true, 'hab-2': i % 2 === 0, 'hab-3': i % 3 === 0, 'hab-4': true },
          waterLiters: isToday ? 1.5 : isQuietAs ? 0 : 1.75,
          dailyInsight: isToday ? 'Judėti ramiai, be skubos.' : '',
          eveningPace: isToday ? 'ramiai' : isRestAs ? 'ramiai' : 'produktyviai',
          eveningBestWin: isToday ? 'Užbaigtas finansų auditas ir ramus vakaras kartu.' : '',
          eveningCompleted: false,
          trackers: {
            waterGlasses: isToday ? 5 : isQuietAs ? 0 : 5 + (i % 4),
            sleepHours: isToday ? 7.5 : sleepAs,
            sleepQuality: isQuietAs ? null : isRestAs || (sleepAs && sleepAs >= 8) ? 'gilus' : sleepAs && sleepAs >= 7 ? 'ramus' : 'neramus',
            supplementsTaken: isQuietAs ? {} : { 'Vitaminas D3': true, Magnis: i % 2 === 0 || isToday, 'Omega-3': i % 3 !== 1 },
          },
        },
        partneris: {
          isRestDay: isRestPartner,
          mood: isToday ? 5 : moodPartner,
          energy: isToday ? 4 : energyPartner,
          note: isToday ? 'Puiki diena! Džiaugiuosi artėjančiu savaitgaliu prie jūros.' : isRestPartner ? 'Poilsio diena su knyga ir lėtais pusryčiais.' : isQuietPartner ? '' : sampleNotesPartner[i % sampleNotesPartner.length],
          focuses: isToday
            ? [
                { id: `f-p-${dk}-1`, text: 'Peržiūrėti balandžio kelionės maršrutą', done: true, owner: 'partneris' },
                { id: `f-p-${dk}-2`, text: 'Kūrybinė valanda be trikdžių', done: false, owner: 'partneris' },
              ]
            : isQuietPartner || isRestPartner
              ? []
              : [{ id: `f-p-${dk}-1`, text: 'Svarbiausias dienos žingsnis', done: true, owner: 'partneris' }],
          trackers: {
            waterGlasses: isToday ? 6 : isQuietPartner ? 0 : 6 + (i % 3),
            sleepHours: isToday ? 8 : isQuietPartner ? null : 7.5,
            sleepQuality: isQuietPartner ? null : 'ramus',
            supplementsTaken: isQuietPartner ? {} : { 'Vitaminas D3': true, Magnis: true },
          },
        },
      },
      tasks: isToday
        ? [
            { id: `t-${dk}-1`, text: 'Ryto mankšta ir kavos ritualas', done: true, scope: 'as', owner: 'as', timeSlot: 'rytas', time: '07:15', priority: 'normal' },
            { id: `t-${dk}-2`, text: 'Užbaigti finansų auditą (1 val.)', done: true, scope: 'as', owner: 'as', timeSlot: 'rytas', time: '08:30', priority: 'butina' },
            { id: `t-${dk}-3`, text: 'Aptarti savaitgalio planus', done: false, scope: 'bendras', owner: 'as', timeSlot: 'rytas', time: '09:30', reminderTime: '09:00', priority: 'butina' },
            { id: `t-${dk}-4`, text: 'Prekių atsiėmimas ir maisto užsakymas', done: false, scope: 'bendras', owner: 'as', timeSlot: 'diena', time: '14:00', reminderTime: '13:30', priority: 'skubu' },
            { id: `t-${dk}-5`, text: 'Darbo susitikimas ir projekto peržiūra', done: true, scope: 'as', owner: 'as', timeSlot: 'diena', time: '16:30', priority: 'butina' },
            { id: `t-${dk}-6`, text: 'Užsakyti prekes namams', done: true, scope: 'bendras', owner: 'partneris', timeSlot: 'diena', time: '17:15', priority: 'normal' },
            { id: `t-${dk}-7`, text: 'Vakaro pasivaikščiojimas kartu', done: false, scope: 'bendras', owner: 'partneris', timeSlot: 'vakaras', time: '19:30', priority: 'butina' },
            { id: `t-${dk}-8`, text: 'Pusvalandis knygai ramiam vakarui', done: false, scope: 'as', owner: 'as', timeSlot: 'vakaras', time: '21:15', priority: 'normal' },
            { id: `t-${dk}-p1`, text: 'Peržiūrėti balandžio kelionės bilietus', done: true, scope: 'as', owner: 'partneris', timeSlot: 'rytas', time: '09:00', priority: 'butina' },
            { id: `t-${dk}-p2`, text: 'Kūrybinis darbas be trukdžių', done: true, scope: 'as', owner: 'partneris', timeSlot: 'diena', time: '11:30', priority: 'normal' },
            { id: `t-${dk}-p3`, text: 'Atsakyti į svarbius laiškus', done: true, scope: 'as', owner: 'partneris', timeSlot: 'diena', time: '14:30', priority: 'normal' },
            { id: `t-${dk}-p4`, text: 'Pasiruošti vakarienei', done: true, scope: 'as', owner: 'partneris', timeSlot: 'vakaras', time: '18:30', priority: 'normal' },
            { id: `t-${dk}-p5`, text: 'Trumpa vakaro joga', done: false, scope: 'as', owner: 'partneris', timeSlot: 'vakaras', time: '20:30', priority: 'normal' },
          ]
        : [],
    };
  }

  const personalMountainAs: MountainPlan = {
    summitTitle: 'Rami, kūrybiška ir sveika kasdienybė',
    summitNote: '2027-ieji – ne lenktynės, o aiškus ritmas: mažiau išsiblaškymo, daugiau gilaus darbo, poilsio ir buvimo čia.',
    camps: [
      {
        quarter: 1,
        campName: 'I stovykla · Šaknys ir miego ritmas',
        periodLabel: 'Sausis – Kovas',
        intention: 'Susikurti švelnų ryto ir vakaro ritmą be skubėjimo.',
        milestones: [
          { id: 'ma-q1-1', text: 'Susikurti ramią vakaro rutiną be ekranų', done: true },
          { id: 'ma-q1-2', text: 'Perskaityti 4 įkvepiančias knygas', done: true },
          { id: 'ma-q1-3', text: 'Atlikti kasmetinius sveikatos tyrimus', done: true },
          { id: 'ma-q1-4', text: 'Sutvarkyti skaitmeninę erdvę ir užrašus', done: false },
        ],
      },
      {
        quarter: 2,
        campName: 'II stovykla · Kūrybinis išskleidimas',
        periodLabel: 'Balandis – Birželis',
        intention: 'Skirti laiko asmeniniam kūrybiniam projektui ir judėjimui lauke.',
        milestones: [
          { id: 'ma-q2-1', text: 'Paleisti nedidelį asmeninį kūrybinį projektą', done: false },
          { id: 'ma-q2-2', text: 'Bent 2 kartus per savaitę judėti gamtoje', done: true },
          { id: 'ma-q2-3', text: 'Išmokti naują fotografijos ar piešimo techniką', done: false },
        ],
      },
      {
        quarter: 3,
        campName: 'III stovykla · Vasaros lengvumas',
        periodLabel: 'Liepa – Rugsėjis',
        intention: 'Sąmoningai sulėtėti, mėgautis gamta ir tikru poilsiu.',
        milestones: [
          { id: 'ma-q3-1', text: '10 dienų tikrų atostogų be darbo laiškų', done: false },
          { id: 'ma-q3-2', text: 'Aplankyti 3 naujus Lietuvos pažintinius takus', done: false },
          { id: 'ma-q3-3', text: 'Išsaugoti vasaros dienoraščio akimirkas', done: false },
        ],
      },
      {
        quarter: 4,
        campName: 'IV stovykla · Branda ir derlius',
        periodLabel: 'Spalis – Gruodis',
        intention: 'Ramiai užbaigti pradėtus darbus ir apmąstyti metų patirtis.',
        milestones: [
          { id: 'ma-q4-1', text: 'Pasiekti metų finansinio rezervo tikslą', done: false },
          { id: 'ma-q4-2', text: 'Parašyti padėkos laišką sau už 2027-uosius', done: false },
          { id: 'ma-q4-3', text: 'Paruošti jaukius žiemos vakarų ritualus', done: false },
        ],
      },
    ],
  };

  const personalMountainPartner: MountainPlan = {
    summitTitle: 'Profesinis aiškumas ir daugiau laiko kūrybai',
    summitNote: 'Rinktis gylį vietoj kiekybės ir nepamiršti sustoti pailsėti.',
    camps: [
      {
        quarter: 1,
        campName: 'I stovykla · Prioritetų išgryninimas',
        periodLabel: 'Sausis – Kovas',
        intention: 'Atsisakyti perteklinio krūvio ir susidėlioti savaitės ribas.',
        milestones: [
          { id: 'mp-q1-1', text: 'Užbaigti pagrindinį žiemos projektą', done: true },
          { id: 'mp-q1-2', text: 'Grįžti prie reguliaraus plaukimo ar jogos', done: true },
          { id: 'mp-q1-3', text: 'Atnaujinti darbų portfelį', done: false },
        ],
      },
      {
        quarter: 2,
        campName: 'II stovykla · Nauji įgūdžiai',
        periodLabel: 'Balandis – Birželis',
        intention: 'Skirti penktadienio rytus mokymuisi ir įkvėpimui.',
        milestones: [
          { id: 'mp-q2-1', text: 'Baigti pasirinktą dizaino ar strategijos kursą', done: false },
          { id: 'mp-q2-2', text: 'Perskaityti 3 profesines knygas', done: false },
        ],
      },
      {
        quarter: 3,
        campName: 'III stovykla · Įkvėpimo kelionės',
        periodLabel: 'Liepa – Rugsėjis',
        intention: 'Pakeisti aplinką ir pasisemti naujų idėjų.',
        milestones: [
          { id: 'mp-q3-1', text: 'Savaitė prie jūros su eskizų sąsiuviniu', done: false },
          { id: 'mp-q3-2', text: 'Susitikti su seniai matytais bičiuliais', done: false },
        ],
      },
      {
        quarter: 4,
        campName: 'IV stovykla · Rami metų pabaiga',
        periodLabel: 'Spalis – Gruodis',
        intention: 'Švęsti mažus žingsnius ir neperdegti gruodį.',
        milestones: [
          { id: 'mp-q4-1', text: 'Iš anksto suplanuoti švenčių dovanas', done: false },
          { id: 'mp-q4-2', text: 'Atlikti metų savianalizę', done: false },
        ],
      },
    ],
  };

  const sharedMountain: MountainPlan = {
    summitTitle: 'Jaukūs namai, bendros kelionės ir gyvas ryšys',
    summitNote: 'Mūsų 2027-ųjų pažadas – reguliarūs pasimatymai be telefonų, šviesesni namai ir dvi įsimintinos kelionės.',
    camps: [
      {
        quarter: 1,
        campName: 'I stovykla · Namų šiluma ir bendras biudžetas',
        periodLabel: 'Sausis – Kovas',
        intention: 'Susikurti jaukią kasdienę erdvę ir aiškų bendrų svajonių fondą.',
        milestones: [
          { id: 'ms-q1-1', text: 'Atnaujinti svetainės apšvietimą ir knygų lentyną', done: true },
          { id: 'ms-q1-2', text: 'Sukurti bendrą kelionių taupyklę 2027 metams', done: true },
          { id: 'ms-q1-3', text: 'Įvesti sekmadienio lėtų pusryčių tradiciją', done: true },
        ],
      },
      {
        quarter: 2,
        campName: 'II stovykla · Pavasario kelionė ir balkono sodas',
        periodLabel: 'Balandis – Birželis',
        intention: 'Išvykti į ilgą savaitgalį ir apželdinti namų balkoną.',
        milestones: [
          { id: 'ms-q2-1', text: 'Savaitgalio išvyka į Kuršių neriją pavasarį', done: false },
          { id: 'ms-q2-2', text: 'Pasodinti prieskonines žoleles ir gėles balkone', done: false },
          { id: 'ms-q2-3', text: 'Suorganizuoti vakarienę artimiausiems draugams', done: true },
        ],
      },
      {
        quarter: 3,
        campName: 'III stovykla · Didžioji vasaros kelionė',
        periodLabel: 'Liepa – Rugsėjis',
        intention: 'Patirti naują šalį lėtu tempu – be skubėjimo per muziejus.',
        milestones: [
          { id: 'ms-q3-1', text: '10 dienų kelionė į Šiaurės Italiją arba Slovėniją', done: false },
          { id: 'ms-q3-2', text: 'Sukurti bendrą vasaros nuotraukų albumą', done: false },
          { id: 'ms-q3-3', text: 'Nakvynė prie ežero rugpjūčio žvaigždžių lietui', done: false },
        ],
      },
      {
        quarter: 4,
        campName: 'IV stovykla · Jaukus ruduo ir bendra retrospektyva',
        periodLabel: 'Spalis – Gruodis',
        intention: 'Sustoti, padėkoti už metus ir ramiai pasitikti žiemą.',
        milestones: [
          { id: 'ms-q4-1', text: 'Savaitgalis SPA arba miško namelyje lapkritį', done: false },
          { id: 'ms-q4-2', text: 'Bendras 2027 metų vakaras su nuotraukomis ir arbata', done: false },
        ],
      },
    ],
  };

  const months = createEmptyMonths();
  const monthIntentions: Record<number, { as: string; partneris: string; shared: string }> = {
    1: { as: 'Pradėti metus tyliai, be triukšmingų pažadų – tik su švelniu ritmu.', partneris: 'Išsigryninti svarbiausius metų darbus ir saugoti miegą.', shared: 'Daugiau jaukių vakarų namuose su žvakėmis ir lėta vakariene.' },
    2: { as: 'Puoselėti šilumą viduje tamsiausiu žiemos mėnesiu.', partneris: 'Maži džiaugsmai kasdien ir mažiau skubėjimo.', shared: 'Bendras kūrybinis savaitgalis ir svetainės atnaujinimas.' },
    3: { as: 'Pabudimas kartu su pavasariu – daugiau šviesos ir gryno oro.', partneris: 'Užbaigti I ketvirtį su lengvumu ir pasirengti balandžiui.', shared: 'Suplanuoti pavasario savaitgalį prie jūros ir atnaujinti namų erdvę.' },
    4: { as: 'Sodinti naujas idėjas ir leisti sau eksperimentuoti.', partneris: 'Skirti penktadienius naujų įgūdžių gilinimui.', shared: 'Pavasario kelionė į Nidą ir balkono žalumos pradžia.' },
    5: { as: 'Žydėjimo mėnuo – daugiau laiko gamtoje ir mažiau ekranų.', partneris: 'Išlaikyti lengvą darbo ir poilsio pusiausvyrą.', shared: 'Iškylos gamtoje ir vakarienė su artimiausiais draugais.' },
    6: { as: 'Šviesiausi vakarai – mėgautis lėtu vasaros startu.', partneris: 'Pasiruošti atostogoms užbaigiant pagrindinius darbus.', shared: 'Joninių savaitgalis gamtoje ir paskutiniai kelionės štrichai.' },
    7: { as: 'Tikras poilsis ir smalsus žvilgsnis į pasaulį.', partneris: 'Atsijungti nuo skubos ir piešti įspūdžius.', shared: 'Didžioji vasaros kelionė ir lėti rytai kalnuose.' },
    8: { as: 'Saugoti vasaros šilumą ir branginti paprastas akimirkas.', partneris: 'Mėgautis vakarais prie vandens ir knygomis.', shared: 'Žvaigždžių stebėjimas prie ežero ir uogų sezonas.' },
    9: { as: 'Švelnus grįžimas į rudeninį struktūros ir mokymosi ritmą.', partneris: 'Naujos rudens idėjos be perkrovos.', shared: 'Pasivaikščiojimai auksiniuose parkuose ir bendras rudens planas.' },
    10: { as: 'Gilus darbas, šilta arbata ir aiškios ribos.', partneris: 'Koncentracija į vieną svarbiausią rudens projektą.', shared: 'Kino vakarai ir jaukūs sekmadienio pyragai.' },
    11: { as: 'Tylos ir dėkingumo mėnuo – daugiau poilsio dienų.', partneris: 'Rūpintis energija ir gera nuotaika tamsiuoju metu.', shared: 'Poilsio savaitgalis miško namelyje.' },
    12: { as: 'Švelnus metų užbaigimas be šventinės įtampos.', partneris: 'Dėkingumas už nuveiktus žingsnius ir laikas su artimaisiais.', shared: 'Švęsti metus kartu ir ramiai pasitikti 2028-uosius.' },
  };
  for (let m = 1; m <= 12; m++) {
    months[m].intentionByPerson = { as: monthIntentions[m].as, partneris: monthIntentions[m].partneris };
    months[m].sharedIntention = monthIntentions[m].shared;
  }

  months[1].focuses = [
    { id: 'mf-1-1', text: 'Susikurti ramią 22:30 miego rutiną', done: true, scope: 'as', owner: 'as' },
    { id: 'mf-1-2', text: 'Peržiūrėti ir supaprastinti mėnesio prenumeratas', done: true, scope: 'bendras', owner: 'as' },
    { id: 'mf-1-3', text: 'Perskaityti „Lėto gyvenimo meną“', done: true, scope: 'as', owner: 'as' },
  ];
  months[1].photos = [
    { id: 'ph-1-1', caption: 'Sausio sniegas Vingio parke', date: '2027-01-10', imageUrl: makeScenicCardDataUrl('#10192b', '#22354f', '#152233', '#e5c158', 'forest'), owner: 'as', scope: 'bendras' },
    { id: 'ph-1-2', caption: 'Rytinė arbata su kardamonu', date: '2027-01-24', imageUrl: makeScenicCardDataUrl('#1e1520', '#382534', '#221821', '#d9b26f', 'tea'), owner: 'partneris', scope: 'bendras' },
  ];
  months[3].focuses = [
    { id: 'mf-3-1', text: 'Ramiai užbaigti I ketvirčio tikslus ir atlikti apžvalgą', done: false, scope: 'as', owner: 'as' },
    { id: 'mf-3-2', text: 'Rezervuoti nakvynę balandžio savaitgaliui Nidoje', done: true, scope: 'bendras', owner: 'partneris' },
    { id: 'mf-3-3', text: 'Pasiruošti pavasario kūrybinio projekto eskizą', done: false, scope: 'as', owner: 'as' },
  ];
  months[3].photos = [
    { id: 'ph-3-1', caption: 'Pirmieji pavasario pumpurai botanikos sode', date: '2027-03-07', imageUrl: makeScenicCardDataUrl('#231b2d', '#493757', '#261e30', '#eeb4c2', 'blossom'), owner: 'as', scope: 'bendras' },
    { id: 'ph-3-2', caption: 'Šviesus kovo rytas prie jūros mintyse', date: '2027-03-14', imageUrl: makeScenicCardDataUrl('#142033', '#294866', '#16293d', '#ecc878', 'sea'), owner: 'partneris', scope: 'bendras' },
    { id: 'ph-3-3', caption: 'Pavasario pievų nuotaika', date: '2027-03-17', imageUrl: makeScenicCardDataUrl('#1c2a24', '#395547', '#1d2d25', '#e4c77b', 'meadow'), owner: 'as', scope: 'as' },
  ];
  months[3].retrospectiveByPerson.as = {
    wins: 'Daugiau šviesos ir energijos! Pavyko išsaugoti ramų ritmą net intensyvesnę darbo savaitę.',
    lessons: 'Kai dieną apriboju iki 3 fokusų, vakare jaučiu pasitenkinimą vietoj kaltės.',
    carryForward: 'Pasivaikščiojimus gamtoje ir savaitės planavimą sekmadienio popietę.',
    letGo: 'Perfekcionizmo pradedant naują kūrybinį projektą.',
    wordOfMonth: 'Pabudimas',
  };

  const yearEvents = [
    { id: 'ye-1', title: 'Metų pradžios tyla', startDate: '2027-01-01', endDate: '2027-01-03', kind: 'poilsis' as const, scope: 'bendras' as const, owner: 'as' as PersonRole },
    { id: 'ye-2', title: 'Svetainės atnaujinimas', startDate: '2027-01-16', endDate: '2027-01-24', kind: 'projektas' as const, scope: 'bendras' as const, owner: 'as' as PersonRole },
    { id: 'ye-3', title: 'Savaitgalis Trakuose', startDate: '2027-02-12', endDate: '2027-02-15', kind: 'kelione' as const, scope: 'bendras' as const, owner: 'partneris' as PersonRole },
    { id: 'ye-4', title: 'I ketvirčio apžvalga', startDate: '2027-03-17', endDate: '2027-03-22', kind: 'projektas' as const, scope: 'as' as const, owner: 'as' as PersonRole },
    { id: 'ye-5', title: 'Nida ir Preila', startDate: '2027-04-15', endDate: '2027-04-19', kind: 'kelione' as const, scope: 'bendras' as const, owner: 'partneris' as PersonRole },
    { id: 'ye-6', title: 'Pavasario kūrybinis projektas', startDate: '2027-04-22', endDate: '2027-05-14', kind: 'projektas' as const, scope: 'as' as const, owner: 'as' as PersonRole },
    { id: 'ye-7', title: 'Gimtadienis!', startDate: '2027-05-06', endDate: '2027-05-06', kind: 'svente' as const, scope: 'bendras' as const, owner: 'as' as PersonRole },
    { id: 'ye-8', title: 'Joninės gamtoje', startDate: '2027-06-22', endDate: '2027-06-25', kind: 'poilsis' as const, scope: 'bendras' as const, owner: 'as' as PersonRole },
    { id: 'ye-9', title: 'Slovėnija · Alpių ir jūros kelionė', startDate: '2027-07-11', endDate: '2027-07-21', kind: 'kelione' as const, scope: 'bendras' as const, owner: 'as' as PersonRole },
    { id: 'ye-10', title: 'Žvaigždžių savaitgalis prie ežero', startDate: '2027-08-12', endDate: '2027-08-15', kind: 'kelione' as const, scope: 'bendras' as const, owner: 'partneris' as PersonRole },
    { id: 'ye-11', title: 'Rudens kūrybinė sesija', startDate: '2027-09-14', endDate: '2027-09-25', kind: 'projektas' as const, scope: 'as' as const, owner: 'partneris' as PersonRole },
    { id: 'ye-12', title: 'Labanoro miško namelis', startDate: '2027-11-12', endDate: '2027-11-15', kind: 'poilsis' as const, scope: 'bendras' as const, owner: 'as' as PersonRole },
    { id: 'ye-13', title: 'Metų užbaigimo retrospektyva', startDate: '2027-12-27', endDate: '2027-12-31', kind: 'ivykis' as const, scope: 'bendras' as const, owner: 'as' as PersonRole },
  ];

  const weeklyItems = [
    { id: 'wk-1', weekKey: refWeekKey, dayIndex: 0 as const, title: 'Savaitės prioritetų susidėliojimas su kava', timeHint: '08:30', done: true, scope: 'as' as const, owner: 'as' as PersonRole },
    { id: 'wk-2', weekKey: refWeekKey, dayIndex: 0 as const, title: 'Bendra vakarienė ir savaitės aptarimas', timeHint: '19:00', done: true, scope: 'bendras' as const, owner: 'as' as PersonRole },
    { id: 'wk-3', weekKey: refWeekKey, dayIndex: 1 as const, title: 'Gilus darbas ties pavasario projektu (90 min.)', timeHint: '10:00', done: true, scope: 'as' as const, owner: 'as' as PersonRole },
    { id: 'wk-4', weekKey: refWeekKey, dayIndex: 1 as const, title: 'Plaukimo treniruotė', timeHint: '18:00', done: true, scope: 'as' as const, owner: 'partneris' as PersonRole },
    { id: 'wk-5', weekKey: refWeekKey, dayIndex: 2 as const, title: 'Pasivaikščiojimas Bernardinų sode', timeHint: '17:30', done: true, scope: 'bendras' as const, owner: 'partneris' as PersonRole },
    { id: 'wk-6', weekKey: refWeekKey, dayIndex: 3 as const, title: 'I ketvirčio tikslų apžvalga', timeHint: '11:00', done: false, scope: 'as' as const, owner: 'as' as PersonRole },
    { id: 'wk-7', weekKey: refWeekKey, dayIndex: 3 as const, title: 'Savaitės pirkinių papildymas ūkininkų turgelyje', timeHint: '18:15', done: false, scope: 'bendras' as const, owner: 'as' as PersonRole },
    { id: 'wk-8', weekKey: refWeekKey, dayIndex: 4 as const, title: 'Lengvesnis penktadienis – užbaigti smulkmenas iki 15:00', timeHint: '14:00', done: false, scope: 'as' as const, owner: 'as' as PersonRole },
    { id: 'wk-9', weekKey: refWeekKey, dayIndex: 4 as const, title: 'Kino vakaras namuose su naminiu pyragu', timeHint: '20:00', done: false, scope: 'bendras' as const, owner: 'partneris' as PersonRole },
    { id: 'wk-10', weekKey: refWeekKey, dayIndex: 5 as const, title: 'Išvyka į pažintinį taką netoli Vilniaus', timeHint: '10:30', done: false, scope: 'bendras' as const, owner: 'as' as PersonRole },
    { id: 'wk-11', weekKey: refWeekKey, dayIndex: 6 as const, title: 'Lėti pusryčiai ir Poilsio diena', timeHint: '10:00', done: false, scope: 'bendras' as const, owner: 'partneris' as PersonRole },
  ];

  const journal = [
    { id: 'j-1', date: '2027-03-16', title: 'Mažiau triukšmo – daugiau tikro buvimo', prompt: 'Kas šią savaitę suteikė aiškumo?', content: 'Pastebėjau, kad kai ryte neatidarau naujienų ir socialinių tinklų, pirmoji dienos valanda priklauso tik man. Trys aiškūs fokusai leidžia nesiblaškyti.', mood: 4, scope: 'as' as const, owner: 'as' as PersonRole, updatedAt: '2027-03-16T20:15:00.000Z' },
    { id: 'j-2', date: '2027-03-09', title: 'Sekmadienio poilsio pamoka', prompt: 'Už ką šiandien jaučiu tylų dėkingumą?', content: 'Anksčiau poilsio dieną jausdavausi lyg „prarandantis pagreitį“. Šįmet mokausi, kad poilsis ir yra mano ritmo pagrindas.', mood: 5, scope: 'as' as const, owner: 'as' as PersonRole, updatedAt: '2027-03-09T19:40:00.000Z' },
    { id: 'j-3', date: '2027-02-22', title: 'Mūsų nauji sekmadienio rytai', prompt: 'Kas mus abu priartina?', content: 'Nusprendėme sekmadieniais niekur neskubėti iki pietų: verdame lėtą kavą ir kalbamės apie mėnesio svajones.', mood: 5, scope: 'bendras' as const, owner: 'partneris' as PersonRole, updatedAt: '2027-02-22T12:10:00.000Z' },
  ];

  const lists = [
    { id: 'l-1', category: 'pirkiniai' as const, title: 'Ekologiška matcha ir ramunėlių arbata', details: 'Iš specializuotos arbatos parduotuvės', tag: 'Gėrimai', done: false, scope: 'bendras' as const, owner: 'as' as PersonRole, createdAt: '2027-03-15T10:00:00.000Z' },
    { id: 'l-2', category: 'pirkiniai' as const, title: 'Švieži smidrai, avokadai, citrinos, rauginta duona', details: 'Ūkininkų turgelis ketvirtadienį', tag: 'Maistas', done: false, scope: 'bendras' as const, owner: 'partneris' as PersonRole, createdAt: '2027-03-16T09:00:00.000Z' },
    { id: 'l-3', category: 'pirkiniai' as const, title: 'Kokybiškas užrašų sąsiuvinis taškuotais lapais', details: 'A5 formato, švelnaus popieriaus', tag: 'Kūrybai', done: true, scope: 'as' as const, owner: 'as' as PersonRole, createdAt: '2027-03-04T14:00:00.000Z' },
    { id: 'l-5', category: 'keliones' as const, title: 'Nida ir Preila – pavasario savaitgalis', details: 'Balandžio 16–18 d. · Dviračiai, Parnidžio kopa, lėta kava uoste.', tag: 'Balandis', done: false, scope: 'bendras' as const, owner: 'partneris' as PersonRole, createdAt: '2027-03-02T11:00:00.000Z' },
    { id: 'l-6', category: 'keliones' as const, title: 'Slovėnija: Bledo ežeras, Sočos slėnis ir Piranas', details: 'Liepos mėn. · 10 dienų kelionė traukiniu ir automobiliu be skubos.', tag: 'Vasara', done: false, scope: 'bendras' as const, owner: 'as' as PersonRole, createdAt: '2027-02-18T18:30:00.000Z' },
    { id: 'l-7', category: 'keliones' as const, title: 'Labanoro girios miško namelis rudenį', details: 'Lapkritis · 2 ramybės naktys su pirtimi ir knygomis.', tag: 'Ruduo', done: false, scope: 'bendras' as const, owner: 'as' as PersonRole, createdAt: '2027-03-10T16:00:00.000Z' },
    { id: 'l-8', category: 'filmai_knygos' as const, title: '„Tobulos dienos“ (Perfect Days, Wim Wenders)', details: 'Apie grožį paprastoje kasdienybėje.', tag: 'Filmas', done: true, scope: 'bendras' as const, owner: 'as' as PersonRole, createdAt: '2027-02-05T20:00:00.000Z' },
    { id: 'l-9', category: 'filmai_knygos' as const, title: '„Keturi tūkstančiai savaičių“ – Oliver Burkeman', details: 'Apie sveiką požiūrį į laiką ir atsisakymą viską spėti.', tag: 'Knyga', done: false, scope: 'as' as const, owner: 'as' as PersonRole, createdAt: '2027-03-01T12:00:00.000Z' },
    { id: 'l-10', category: 'filmai_knygos' as const, title: '„Praėję gyvenimai“ (Past Lives)', details: 'Jautrus filmas ramiam penktadienio vakarui.', tag: 'Filmas', done: false, scope: 'bendras' as const, owner: 'partneris' as PersonRole, createdAt: '2027-03-11T19:20:00.000Z' },
    { id: 'l-12', category: 'pastabos' as const, title: 'Mūsų 2027 m. namų ritualai', details: '1. Sekmadienio rytas be žadintuvo.\n2. Penktadienio vakaras – jaukus filmas.\n3. Kartą per mėnesį – bendra arbata ir praėjusio mėnesio peržiūra.', tag: 'Ritualai', done: false, scope: 'bendras' as const, owner: 'as' as PersonRole, createdAt: '2027-01-06T18:00:00.000Z' },
    { id: 'l-13', category: 'pastabos' as const, title: 'Idėjos pavasario kūrybiniam projektui', details: 'Maža foto esė serija apie ankstyvus Vilniaus rytus.', tag: 'Idėja', done: false, scope: 'as' as const, owner: 'as' as PersonRole, createdAt: '2027-03-14T08:40:00.000Z' },
  ];

  return {
    version: 1,
    isDemoData: true,
    updatedAt: new Date().toISOString(),
    profileNames: { as: 'Aš', partneris: 'Partneris' },
    scopeLabels: { as: 'Aš', bendras: 'Mūsų' },
    trackerSettings: {
      as: { ...DEFAULT_TRACKER_SETTINGS, supplementList: [...DEFAULT_TRACKER_SETTINGS.supplementList] },
      partneris: { water: true, sleep: true, supplements: true, waterGoal: 7, supplementList: ['Vitaminas D3', 'Magnis', 'B grupės vitaminai'] },
    },
    days,
    mountain: {
      personalByPerson: { as: personalMountainAs, partneris: personalMountainPartner },
      shared: sharedMountain,
    },
    months,
    yearEvents,
    weeklyItems,
    lifeWheelByPerson: {
      as: {
        current: { sveikata: 8, santykiai: 9, karjera: 7, finansai: 7, kuryba: 6, poilsis: 8, aplinka: 8, ramybe: 8 },
        snapshots: [
          { id: 'lw-as-1', label: '2027 m. sausis', date: '2027-01-12', scores: { sveikata: 6, santykiai: 8, karjera: 6, finansai: 6, kuryba: 5, poilsis: 5, aplinka: 7, ramybe: 6 } },
        ],
      },
      partneris: {
        current: { sveikata: 7, santykiai: 9, karjera: 8, finansai: 7, kuryba: 7, poilsis: 7, aplinka: 8, ramybe: 7 },
        snapshots: [],
      },
    },
    journal,
    lists,
    habits: DEFAULT_HABITS.map((h) => ({ ...h })),
    customQuotes: DEFAULT_CUSTOM_QUOTES.map((q) => ({ ...q })),
    partnerCheersSent: {},
  };
}
