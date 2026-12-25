import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  formatLithuanianDate,
  formatShortLithuanianDate,
  getDaysInMonth,
  getMondayWeekdayIndex,
  getQuarterFromDate,
  getWeekKeyForDate,
  parseDateKey,
  toDateKey,
} from '../src/lib/dates2027.ts';
import { build } from 'esbuild';

let voiceModPromise = null;
async function loadVoiceAssistantModule() {
  if (!voiceModPromise) {
    voiceModPromise = (async () => {
      const result = await build({
        entryPoints: ['src/lib/voiceAssistant.ts'],
        bundle: true,
        format: 'esm',
        platform: 'neutral',
        write: false,
        define: {
          'import.meta.env.VITE_PUSH_API_URL': '""',
          'import.meta.env.VITE_PUSH_API_SECRET': '""',
          'import.meta.env.VITE_VOICE_API_URL': '""',
        },
      });
      const code = result.outputFiles[0].text;
      const url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
      return import(url);
    })();
  }
  return voiceModPromise;
}

function createMinimalAppData() {
  const months = {};
  for (let m = 1; m <= 12; m += 1) {
    months[m] = {
      month: m,
      intentionByPerson: { as: '', partneris: '' },
      sharedIntention: '',
      focuses: [],
      photos: [],
      retrospective: { workedWell: '', feltHeavy: '', nextMonthFocus: '' },
    };
  }
  const makeCamp = (quarter) => ({ quarter, title: `Q${quarter}`, milestones: [] });
  return {
    version: 1,
    updatedAt: '2027-01-01T00:00:00.000Z',
    isDemoData: false,
    profileNames: { as: 'Tomas', partneris: 'Partnerė' },
    trackerSettings: { waterGoal: 2, sleepGoal: 7.5 },
    days: {},
    months,
    weeklyItems: [],
    yearEvents: [],
    mountain: {
      personalByPerson: {
        as: { summitTitle: '', summitNote: '', camps: [1, 2, 3, 4].map(makeCamp) },
        partneris: { summitTitle: '', summitNote: '', camps: [1, 2, 3, 4].map(makeCamp) },
      },
      shared: { summitTitle: '', summitNote: '', camps: [1, 2, 3, 4].map(makeCamp) },
    },
    lifeWheelByPerson: { as: [], partneris: [] },
    journal: [],
    lists: [],
    habits: [],
    customQuotes: [],
    partnerPings: [],
  };
}

test('dates2027 helpers compute 2027 calendar values accurately', () => {
  assert.equal(getDaysInMonth(2, 2027), 28);
  assert.equal(toDateKey(2027, 1, 5), '2027-01-05');
  assert.deepEqual(parseDateKey('2027-03-19'), { year: 2027, month: 3, day: 19 });
  assert.equal(addDays('2027-01-31', 1), '2027-02-01');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(getMondayWeekdayIndex('2027-01-04'), 0); // Monday
  assert.equal(getQuarterFromDate('2027-10-01'), 4);
  assert.equal(getWeekKeyForDate('2027-01-04'), '2027-W02');
  assert.ok(formatLithuanianDate('2027-01-05').includes('sausio'));
  assert.ok(formatShortLithuanianDate('2027-01-05').length > 0);
});

test('applyVoiceActions adds tasks, grocery items, trackers, and caps focuses at 3', async () => {
  const { applyVoiceActions, describeVoiceAction } = await loadVoiceAssistantModule();
  const base = createMinimalAppData();
  const res = applyVoiceActions(
    base,
    [
      { type: 'add_task', text: 'Paskambinti odontologui', date: '2027-01-10', reminderTime: '9:30', priority: 'butina' },
      { type: 'add_list_item', category: 'pirkiniai', title: 'Pienas', quantity: 2, unit: 'l', scope: 'bendras' },
      { type: 'log_trackers', date: '2027-01-10', waterGlassesDelta: 2, waterLitersDelta: 0.5, mood: 5 },
      { type: 'add_focus', date: '2027-01-10', text: 'Fokusas 1' },
      { type: 'add_focus', date: '2027-01-10', text: 'Fokusas 2' },
      { type: 'add_focus', date: '2027-01-10', text: 'Fokusas 3' },
      { type: 'add_focus', date: '2027-01-10', text: 'Fokusas 4 (neturi tilpti)' },
    ],
    { role: 'as', viewMode: 'as', selectedDate: '2027-01-10' }
  );

  const day = res.nextData.days['2027-01-10'];
  assert.equal(day.tasks.length, 1);
  assert.equal(day.tasks[0].reminderTime, '09:30');
  assert.equal(day.tasks[0].timeSlot, 'rytas');
  assert.equal(day.byPerson.as.focuses.length, 3);
  assert.equal(day.byPerson.as.mood, 5);
  assert.equal(day.byPerson.as.trackers.waterGlasses, 2);
  assert.equal(day.byPerson.as.waterLiters, 0.5);
  assert.equal(res.nextData.lists.length, 1);
  assert.equal(res.nextData.lists[0].title, 'Pienas');

  const desc = describeVoiceAction(
    { type: 'add_list_item', category: 'pirkiniai', title: 'Pienas', quantity: 2, unit: 'l' },
    '2027-01-10'
  );
  assert.equal(desc.badge, 'Pirkiniai');
  assert.ok(desc.title.includes('Pienas'));
});

test('applyVoiceActions strips ⏰ from send_partner_ping to protect MacroDroid alarm rule', async () => {
  const { applyVoiceActions } = await loadVoiceAssistantModule();
  const base = createMinimalAppData();
  const res = applyVoiceActions(
    base,
    [{ type: 'send_partner_ping', message: '⏰ Nepamiršk nupirkti duonos ⏰' }],
    { role: 'as', viewMode: 'musu', selectedDate: '2027-01-10' }
  );

  assert.equal(res.partnerMessagesToPush.length, 1);
  assert.equal(res.partnerMessagesToPush[0].includes('⏰'), false);
  assert.equal(res.nextData.partnerPings[0].message.includes('⏰'), false);
});

test('applyVoiceActions creates recurring tasks and recurringTasks helpers handle rollover without duplicates', async () => {
  const { applyVoiceActions, describeVoiceAction } = await loadVoiceAssistantModule();
  const recBundle = await build({
    entryPoints: ['src/lib/recurringTasks.ts'],
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    write: false,
  });
  const recMod = await import(
    `data:text/javascript;base64,${Buffer.from(recBundle.outputFiles[0].text).toString('base64')}`
  );

  const base = createMinimalAppData();
  const voiceRes = applyVoiceActions(
    base,
    [
      {
        type: 'add_recurring_task',
        text: 'Sumokėti mokesčius',
        frequency: 'monthly',
        dayOfMonth: 15,
        startDate: '2027-01-01',
        reminderTime: '10:00',
        priority: 'butina',
        scope: 'bendras',
      },
      {
        type: 'add_task',
        text: 'Paskambinti bankui',
        date: '2027-01-15',
        timeSlot: 'diena',
        scope: 'as',
      },
    ],
    { role: 'as', viewMode: 'as', selectedDate: '2027-01-15' }
  );

  assert.equal(voiceRes.nextData.recurringTasks.length, 1);
  const desc = describeVoiceAction(
    { type: 'add_recurring_task', text: 'Sumokėti mokesčius', frequency: 'monthly', dayOfMonth: 15, reminderTime: '10:00' },
    '2027-01-15'
  );
  assert.equal(desc.badge, 'Pasikartojanti');
  assert.ok(desc.meta.includes('15 d.'));

  const jan15Tasks = recMod.getEffectiveTasksForDate(voiceRes.nextData, '2027-01-15');
  assert.equal(jan15Tasks.length, 2);

  // Move both unfinished tasks from Jan 15 to Jan 16
  const moved = recMod.moveUndoneTasksToTomorrow(voiceRes.nextData, '2027-01-15', jan15Tasks);
  assert.equal(moved.movedCount, 2);
  assert.equal(recMod.getEffectiveTasksForDate(moved.nextData, '2027-01-15').length, 0);
  const jan16Tasks = recMod.getEffectiveTasksForDate(moved.nextData, '2027-01-16');
  assert.equal(jan16Tasks.length, 2);

  // Moving same tasks again should not create duplicates on Jan 16
  const movedAgain = recMod.moveUndoneTasksToTomorrow(moved.nextData, '2027-01-15', jan15Tasks);
  assert.equal(recMod.getEffectiveTasksForDate(movedAgain.nextData, '2027-01-16').length, 2);
});
