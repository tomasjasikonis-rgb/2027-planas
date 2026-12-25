import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTaskReminderTitle,
  collectEffectiveDayTasks,
  findMatchedPeriodicSlot,
  formatNudgeBody,
  formatNudgeTitle,
  getPeriodicSettingsForRole,
  matchesRecurringRuleOnDate,
  parseReminderMinutes,
  pruneExpiredPushSubscriptions,
} from '../api/check-reminders.js';

test('exact-time task reminders always include ⏰ emoji for MacroDroid alarm', () => {
  const normal = buildTaskReminderTitle({ priority: 'normal', scope: 'as' }, '09:30');
  const important = buildTaskReminderTitle({ priority: 'butina', scope: 'bendras' }, '14:00');
  const urgent = buildTaskReminderTitle({ priority: 'skubu', scope: 'as' }, '18:15');

  assert.ok(normal.includes('⏰'));
  assert.ok(important.includes('⏰'));
  assert.ok(important.includes('Mūsų'));
  assert.ok(urgent.includes('⏰'));
  assert.ok(urgent.includes('LABAI SKUBU'));
});

test('periodic gentle nudge titles NEVER include ⏰ emoji and use Lithuanian grammar', () => {
  for (const count of [1, 2, 5, 11, 21, 22]) {
    for (const importantOnly of [true, false]) {
      const title = formatNudgeTitle(count, importantOnly);
      assert.equal(title.includes('⏰'), false, `Unexpected ⏰ in nudge title: ${title}`);
    }
  }
  assert.equal(formatNudgeTitle(1, true), '📋 Liko 1 svarbus darbas');
  assert.equal(formatNudgeTitle(5, true), '📋 Liko 5 svarbūs darbai');
  assert.equal(formatNudgeTitle(10, true), '📋 Liko 10 svarbių darbų');
  assert.equal(formatNudgeTitle(11, false), '📋 Liko 11 nepadarytų darbų');
});

test('periodic gentle nudge body strips ⏰ emoji even if user task text contains it', () => {
  const body = formatNudgeBody([
    { text: '⏰ Paskambinti gydytojui', priority: 'skubu' },
    { text: 'Nupirkti pieno ⏰', priority: 'butina' },
    { text: 'Perskaityti knygą', priority: 'normal' },
    { text: 'Ketvirta užduotis', priority: 'normal' },
  ]);

  assert.equal(body.includes('⏰'), false);
  assert.ok(body.includes('Paskambinti gydytojui'));
  assert.ok(body.includes('(+1)'));
});

test('findMatchedPeriodicSlot matches within 2-minute window and respects enabled flag', () => {
  const settings = getPeriodicSettingsForRole(
    {
      periodicReminderByPerson: {
        as: { enabled: true, intervalHours: 2, startHour: 9, endHour: 21, filter: 'important' },
      },
    },
    'as'
  );

  assert.equal(findMatchedPeriodicSlot(settings, 9 * 60), '09:00');
  assert.equal(findMatchedPeriodicSlot(settings, 11 * 60 + 2), '11:00');
  assert.equal(findMatchedPeriodicSlot(settings, 11 * 60 + 5), null);
  assert.equal(findMatchedPeriodicSlot({ ...settings, enabled: false }, 9 * 60), null);
});

test('parseReminderMinutes parses valid HH:MM and rejects invalid inputs', () => {
  assert.equal(parseReminderMinutes('00:00'), 0);
  assert.equal(parseReminderMinutes('08:45'), 525);
  assert.equal(parseReminderMinutes('23:59'), 1439);
  assert.equal(parseReminderMinutes('24:00'), null);
  assert.equal(parseReminderMinutes('9:30'), null);
  assert.equal(parseReminderMinutes(null), null);
});

test('pruneExpiredPushSubscriptions removes 404/410 endpoints while preserving active ones', () => {
  const data = {
    days: {},
    pushSubscriptions: {
      as: [
        { endpoint: 'https://fcm.googleapis.com/old-1' },
        { endpoint: 'https://fcm.googleapis.com/active-1' },
      ],
      partneris: [
        { endpoint: 'https://web.push.apple.com/old-2' },
      ],
    },
  };
  const expired = new Set([
    'https://fcm.googleapis.com/old-1',
    'https://web.push.apple.com/old-2',
  ]);

  const { nextData, removedCount } = pruneExpiredPushSubscriptions(data, expired);
  assert.equal(removedCount, 2);
  assert.deepEqual(nextData.pushSubscriptions.as, [{ endpoint: 'https://fcm.googleapis.com/active-1' }]);
  assert.deepEqual(nextData.pushSubscriptions.partneris, []);
  // Original object stays untouched
  assert.equal(data.pushSubscriptions.as.length, 2);
});

test('check-reminders evaluates recurring tasks (weekly, monthly clamp, skipped & materialized)', () => {
  const weeklyRule = {
    id: 'rec-trash',
    text: 'Išnešti šiukšles',
    frequency: 'weekly',
    daysOfWeek: [0, 3], // Monday, Thursday
    startDate: '2027-01-01',
    timeSlot: 'vakaras',
    reminderTime: '20:00',
    priority: 'butina',
    scope: 'bendras',
    owner: 'as',
    active: true,
  };
  const monthlyRule = {
    id: 'rec-bills',
    text: 'Sumokėti mokesčius',
    frequency: 'monthly',
    dayOfMonth: 31,
    startDate: '2027-01-01',
    timeSlot: 'rytas',
    reminderTime: '10:00',
    priority: 'skubu',
    scope: 'bendras',
    owner: 'as',
    active: true,
  };

  assert.equal(matchesRecurringRuleOnDate(weeklyRule, '2027-01-04'), true); // Monday
  assert.equal(matchesRecurringRuleOnDate(weeklyRule, '2027-01-05'), false); // Tuesday
  assert.equal(matchesRecurringRuleOnDate(monthlyRule, '2027-02-28'), true); // Feb clamp 31 -> 28
  assert.equal(matchesRecurringRuleOnDate(monthlyRule, '2027-02-27'), false);

  const tasks = collectEffectiveDayTasks(
    {
      days: {
        '2027-01-04': {
          tasks: [
            { id: 't1', text: 'Išnešti šiukšles', done: true, sourceRecurringId: 'rec-trash', reminderTime: '20:00' },
          ],
        },
      },
      recurringTasks: [weeklyRule, { ...monthlyRule, dayOfMonth: 4 }],
    },
    '2027-01-04'
  );

  // Materialized weekly rule should not be duplicated; monthly rule should be included virtually
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].done, true);
  assert.equal(tasks[1].sourceRecurringId, 'rec-bills');
  assert.equal(tasks[1].reminderTime, '10:00');
});
