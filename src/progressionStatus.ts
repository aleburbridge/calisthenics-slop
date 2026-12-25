import { FIX_APT_SERIES_ID } from './types.ts';
import { workoutDayNumber } from './workoutDay.ts';
import type { Progression, UserProgressionStatus, WorkoutLog } from './types.ts';

type Progress = Pick<UserProgressionStatus, 'current_step' | 'beginner_done'>;

function meetsGate(logs: WorkoutLog[], sets: number | null, reps: number | null, seconds: number | null) {
  if (seconds != null) return logs.some(log => (log.seconds_completed ?? 0) >= seconds);
  if (sets != null && reps != null) return logs.filter(log => (log.reps_completed ?? 0) >= reps).length >= sets;
  return false;
}

// All current beginner standards require a single hold or set.
// Keep this in sync with the logged_beginner_standards view.
export function meetsBeginnerStandard(p: Progression, log: WorkoutLog) {
  return p.series_id !== FIX_APT_SERIES_ID && log.progression_id === p.id &&
    meetsGate([log], p.beginner_sets, p.beginner_reps, p.beginner_seconds);
}

export function loggedBeginnerStandards(progressions: Progression[], logs: WorkoutLog[]) {
  const byId = new Map(progressions.map(p => [p.id, p]));
  const logged = new Set<string>();
  for (const log of logs) {
    const p = byId.get(log.progression_id);
    if (p && meetsBeginnerStandard(p, log)) logged.add(p.id);
  }
  return logged;
}

export function beginnerUnlocks(
  progressions: Progression[],
  statuses: UserProgressionStatus[],
  loggedIds: Iterable<string>,
) {
  const earned = new Set(loggedIds);
  for (const p of progressions) {
    if (p.series_id === FIX_APT_SERIES_ID) continue;
    const status = statuses.find(s => s.series_id === p.series_id);
    if (status && (p.step_number < status.current_step ||
      (p.step_number === status.current_step && status.beginner_done))) earned.add(p.id);
  }
  return earned;
}

export function progressAfterWorkout(
  progression: Progression,
  status: UserProgressionStatus | undefined,
  logs: WorkoutLog[],
  loggedAt = new Date(),
): Progress | null {
  const currentStep = status?.current_step ?? 1;
  if (progression.series_id === FIX_APT_SERIES_ID || progression.step_number !== currentStep) return null;

  const day = workoutDayNumber(loggedAt);
  const today = logs.filter(log =>
    log.progression_id === progression.id && workoutDayNumber(new Date(log.logged_at)) === day,
  );
  if (!status?.beginner_done) {
    const { beginner_sets, beginner_reps, beginner_seconds } = progression;
    const hasBeginnerGate = beginner_seconds != null || (beginner_sets != null && beginner_reps != null);
    if (hasBeginnerGate && !meetsGate(today, beginner_sets, beginner_reps, beginner_seconds)) return null;
  }

  const { gate_sets, gate_reps, gate_seconds } = progression;
  if (meetsGate(today, gate_sets, gate_reps, gate_seconds)) {
    const nextStep = currentStep + 1;
    const limit = status?.beginner_done ? 11 : 10;
    return nextStep <= limit ? { current_step: nextStep, beginner_done: false } : null;
  }

  return status?.beginner_done ? null : { current_step: currentStep, beginner_done: true };
}

export function withUpdatedStatus(
  statuses: UserProgressionStatus[],
  workout: WorkoutLog,
  seriesId: number,
  progress: Progress,
) {
  const previous = statuses.find(status => status.series_id === seriesId);
  const updated: UserProgressionStatus = {
    id: previous?.id ?? crypto.randomUUID(),
    user_id: workout.user_id,
    series_id: seriesId,
    unlocked_at: previous?.current_step === progress.current_step ? previous.unlocked_at : workout.logged_at,
    ...progress,
  };
  return [...statuses.filter(status => status.series_id !== seriesId), updated];
}
