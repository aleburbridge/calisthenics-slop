import assert from 'node:assert/strict';
import test from 'node:test';
import { workoutDayNumber, workoutDayStart, workoutMonthStart } from '../src/workoutDay.ts';
import { countWorkoutStreak } from '../src/workoutStreak.ts';
import { progressAfterWorkout } from '../src/progressionStatus.ts';

test('the first three hours of January belong to December, including the month query bounds', () => {
  const start = new Date(2026, 11, 31, 3);
  const end = workoutMonthStart(2026, 12);
  assert.deepEqual(end, new Date(2027, 0, 1, 3));
  for (const now of [new Date(2026, 11, 31, 23, 59), new Date(2027, 0, 1), new Date(end.getTime() - 1)]) {
    assert.deepEqual(workoutDayStart(now), start);
    assert.deepEqual(workoutDayStart(now, 1), end);
  }
  assert.deepEqual(workoutDayStart(end), end);
  assert.deepEqual(workoutDayStart(end, 1), new Date(2027, 0, 2, 3));
});

test('midnight neither extends a streak nor ends the grace day', () => {
  const day = (date, hour) => workoutDayNumber(new Date(2026, 11, date, hour));
  const days = new Set([day(23, 22), day(24, 0)]);
  assert.equal(countWorkoutStreak(days, day(24, 0)), 1);
  assert.equal(countWorkoutStreak(days, day(25, 2)), 1);
  assert.equal(countWorkoutStreak(days, day(25, 3)), 0);
  days.add(day(25, 2));
  assert.equal(countWorkoutStreak(days, day(25, 3)), 2);
  days.add(day(25, 3));
  assert.equal(countWorkoutStreak(days, day(25, 3)), 3);
});

test('progression goals combine late-night sets only up to the cutoff', () => {
  const progression = { id: 'push', series_id: 1, step_number: 1, gate_sets: 2, gate_reps: 10 };
  const status = { current_step: 1, beginner_done: true };
  const log = date => ({ progression_id: 'push', reps_completed: 10, logged_at: date.toISOString() });
  const progress = at => progressAfterWorkout(progression, status, [log(at), log(new Date(2026, 11, 24, 23))], at);
  assert.deepEqual(progress(new Date(2026, 11, 25, 2, 59)), { current_step: 2, beginner_done: false });
  assert.equal(progress(new Date(2026, 11, 25, 3)), null);
});

test('3 a.m. remains the cutoff on 23- and 25-hour days', t => {
  const original = process.env.TZ;
  t.after(() => {
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  });
  process.env.TZ = 'America/New_York';
  for (const [month, date, hours] of [[2, 8, 23], [10, 1, 25]]) {
    const start = new Date(2026, month, date - 1, 3);
    const end = new Date(2026, month, date, 3);
    assert.equal(end - start, hours * 3_600_000);
    assert.deepEqual(workoutDayStart(start, 1), end);
    assert.deepEqual(workoutDayStart(new Date(end.getTime() - 1)), start);
    assert.equal(workoutDayNumber(end), workoutDayNumber(start) + 1);
  }
});
