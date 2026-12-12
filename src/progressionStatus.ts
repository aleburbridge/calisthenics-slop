import { FIX_APT_SERIES_ID, isToday } from './types';
import type { Progression, UserProgressionStatus, WorkoutLog } from './types';

type Progress = Pick<UserProgressionStatus, 'current_step' | 'beginner_done'>;

function meetsGate(logs: WorkoutLog[], sets: number | null, reps: number | null, seconds: number | null) {
  if (seconds != null) return logs.some(log => (log.seconds_completed ?? 0) >= seconds);
  if (sets != null && reps != null) return logs.filter(log => (log.reps_completed ?? 0) >= reps).length >= sets;
  return false;
}

export function progressAfterWorkout(
  progression: Progression,
  status: UserProgressionStatus | undefined,
  logs: WorkoutLog[],
): Progress | null {
  const currentStep = status?.current_step ?? 1;
  if (progression.series_id === FIX_APT_SERIES_ID || progression.step_number !== currentStep) return null;

  const today = logs.filter(log => log.progression_id === progression.id && isToday(log.logged_at));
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
