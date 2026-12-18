import assert from 'node:assert/strict';
import test from 'node:test';
import records from '../src/guestProgressions.json' with { type: 'json' };
import { beginnerUnlocks, loggedBeginnerStandards, progressAfterWorkout } from '../src/progressionStatus.ts';

const exercises = records.filter(p => p.step_number !== null);
const crow = exercises.find(p => p.name === 'Crow Stands');
const wall = exercises.find(p => p.name === 'Wall Headstands');
const hold = seconds => ({ progression_id: crow.id, seconds_completed: seconds, logged_at: new Date().toISOString() });

test('one qualifying Crow Stand unlocks just Crow Stands, including past practice', () => {
  const status = { series_id: 6, current_step: 1, beginner_done: false };
  assert.equal(progressAfterWorkout(crow, status, [hold(60)]), null);
  assert.equal(loggedBeginnerStandards(exercises, [hold(9), hold(9)]).size, 0);
  const past = { ...hold(10), logged_at: '2025-01-01T12:00:00Z' };
  const logged = loggedBeginnerStandards(exercises, [past, hold(9)]);
  assert.deepEqual(beginnerUnlocks(exercises, [status], logged), new Set([crow.id]));
  assert.deepEqual(beginnerUnlocks(exercises, [], logged), new Set([crow.id]));
});

test('sequential progress and repeated holds count each beginner standard once', () => {
  const logged = loggedBeginnerStandards(exercises, [hold(10), hold(30)]);
  const status = { series_id: 6, current_step: 2, beginner_done: false };
  const both = new Set([wall.id, crow.id]);
  assert.deepEqual(beginnerUnlocks(exercises, [status], logged), both);
  status.beginner_done = true;
  assert.deepEqual(beginnerUnlocks(exercises, [status], logged), both);
  assert.deepEqual(beginnerUnlocks(exercises, [status], []), both);
  assert.deepEqual(progressAfterWorkout(crow, status, [hold(60)]), { current_step: 3, beginner_done: false });
  assert.equal(beginnerUnlocks(exercises, [], []).size, 0);
});

test('rep standards require a qualifying set and exclude retired exercises and Fix APT', () => {
  const logs = [
    { progression_id: 'guest-1-2', reps_completed: 10 },
    { progression_id: 'guest-1-3', reps_completed: 9 },
    { progression_id: 'guest-2-1', reps_completed: 50 },
    { progression_id: 'guest-7-2', seconds_completed: 60 },
  ];
  assert.deepEqual(loggedBeginnerStandards(exercises, logs), new Set(['guest-1-2']));
});
