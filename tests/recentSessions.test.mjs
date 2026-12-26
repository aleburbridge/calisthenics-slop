import assert from 'node:assert/strict';
import test from 'node:test';
import { lastWorkout, loadSessionLogs, recentSessions, summarizeSets } from '../src/recentSessions.ts';

function set(day, reps, overrides = {}) {
  return {
    progression_id: 'push-ups',
    logged_at: new Date(2026, 11, day, 12).toISOString(),
    reps_completed: reps,
    sets_completed: 1,
    ...overrides,
  };
}

test('last workout skips today and rest days and groups all exercises from one workout day', () => {
  const logs = [
    set(24, 15),
    set(21, 8, { logged_at: new Date(2026, 11, 21, 2, 59).toISOString() }),
    set(20, null, { progression_id: 'plank', seconds_completed: 65, sets_completed: null }),
    set(20, 10, { sets_completed: 2 }),
    set(20, 10, { logged_at: new Date(2026, 11, 20, 3).toISOString() }),
    set(20, 5, { logged_at: new Date(2026, 11, 20, 2, 59).toISOString() }),
  ];
  assert.deepEqual(lastWorkout(logs, new Date(2026, 11, 24, 3)), {
    date: new Date(2026, 11, 20, 3),
    exercises: [
      { progressionId: 'push-ups', sets: ['3 × 10 reps', '1 × 8 reps'] },
      { progressionId: 'plank', sets: ['1 × 1:05'] },
    ],
  });
});

test('last workout stays empty until the first workout day ends', () => {
  const today = new Date(2026, 11, 24, 3);
  assert.equal(lastWorkout([], today), null);
  assert.equal(lastWorkout([set(24, 10, { logged_at: today.toISOString() })], today), null);
});

test('last workout loads every set across pages and stops after reaching an older day', async () => {
  const logs = Array.from({ length: 120 }, (_, index) => set(index < 51 ? 20 : 19, 10));
  const offsets = [];
  const loaded = await loadSessionLogs(async (offset, size) => {
    offsets.push(offset);
    return logs.slice(offset, offset + size);
  }, 'last');
  assert.deepEqual(offsets, [0, 50]);
  const workout = lastWorkout(loaded, new Date(2026, 11, 21, 3));
  assert.deepEqual(workout.exercises[0].sets, ['51 × 10 reps']);
});

test('same-day sets combine by rep count and keep notes with the matching line', () => {
  const logs = [
    set(20, 10, { notes: 'last' }),
    set(20, 12),
    set(20, 10, { notes: 'first' }),
    set(19, 10, { sets_completed: 2 }),
    set(19, 10),
  ];
  const sessions = recentSessions(logs, 'push-ups');
  assert.deepEqual(sessions.map(day => day.sets), [
    [{ value: '2 × 10 reps', notes: 'first · last' }, { value: '1 × 12 reps', notes: '' }],
    [{ value: '3 × 10 reps', notes: '' }],
  ]);
});

test('sets across midnight share the previous date until 3 a.m. local time', () => {
  const logs = [
    set(21, 15, { logged_at: new Date(2026, 11, 21, 3).toISOString() }),
    set(21, 12, { logged_at: new Date(2026, 11, 21, 2, 59).toISOString() }),
    set(20, 12, { logged_at: new Date(2026, 11, 20, 23, 59).toISOString() }),
    set(20, 10),
  ];
  const sessions = recentSessions(logs, 'push-ups');
  assert.deepEqual(sessions.map(session => session.date.getDate()), [21, 20]);
  assert.deepEqual(sessions[1].sets.map(line => line.value), ['1 × 10 reps', '2 × 12 reps']);
});

test('the five-day limit includes every set on the fifth day and excludes other exercises', () => {
  const logs = [set(7, 10, { progression_id: 'squats' }), ...[6, 5, 4, 3, 2, 2, 1].map(day => set(day, 10))];
  const sessions = recentSessions(logs, 'push-ups');
  assert.deepEqual(sessions.map(day => day.date.getDate()), [6, 5, 4, 3, 2]);
  assert.equal(sessions[4].sets[0].value, '2 × 10 reps');
});

test('timed sets retain duration formatting', () => {
  const logs = [65, 65, 30].map(seconds => set(20, null, { sets_completed: null, seconds_completed: seconds }));
  const [session] = recentSessions(logs, 'push-ups');
  assert.deepEqual(session.sets.map(line => line.value), ['1 × 30s', '2 × 1:05']);
});

test('cloud loads continue across a split day and stop once five days are complete', async () => {
  const logs = Array.from({ length: 120 }, (_, index) => set(20 - Math.floor(index / 11), 10));
  const offsets = [];
  const loaded = await loadSessionLogs(async (offset, size) => {
    offsets.push(offset);
    return logs.slice(offset, offset + size);
  });
  assert.deepEqual(offsets, [0, 50]);
  assert.equal(recentSessions(loaded, 'push-ups')[4].sets[0].value, '11 × 10 reps');
});

test('calendar history includes older days and combines sets spanning two pages', async () => {
  const logs = Array.from({ length: 63 }, (_, index) => set(20 - Math.floor(index / 7), 10));
  const loaded = await loadSessionLogs(async (offset, size) => logs.slice(offset, offset + size), 'month');
  assert.deepEqual(loaded, logs);
  const selected = loaded.filter(log => new Date(log.logged_at).getDate() === 13);
  assert.deepEqual(summarizeSets(selected), [{ value: '7 × 10 reps', notes: '' }]);
});
