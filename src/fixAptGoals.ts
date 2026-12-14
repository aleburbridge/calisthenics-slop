import { useEffect, useState } from 'react';
import { useApp } from './AppContext';
import { supabase } from './supabase';
import { FIX_APT_SERIES_ID, isTimedHold } from './types';
import type { Progression, WorkoutLog } from './types';

export interface FixAptGoal {
  reps: number | null;
  seconds: number | null;
  text: string;
}

function goalFromLastLog(
  progression: Progression,
  lastLog?: Pick<WorkoutLog, 'reps_completed' | 'seconds_completed'>,
): FixAptGoal {
  if (progression.gate_seconds != null) {
    const seconds = lastLog?.seconds_completed != null ? lastLog.seconds_completed + 5 : progression.gate_seconds;
    return { reps: null, seconds, text: seconds + 's hold' };
  }
  const reps = lastLog?.reps_completed != null ? lastLog.reps_completed + 1 : (progression.gate_reps ?? 10);
  return { reps, seconds: null, text: reps + ' reps' };
}

export function useFixAptGoals(enabled: boolean) {
  const { user, isGuest, logs, progressions, historyRevision } = useApp();
  const userId = user?.id;
  const [snapshot, setSnapshot] = useState<{
    userId: string;
    revision: number;
    goals: Map<string, FixAptGoal | null>;
  } | null>(null);

  useEffect(() => {
    if (!enabled || !userId) return;
    const controller = new AbortController();
    const exercises = progressions.filter(progression => progression.series_id === FIX_APT_SERIES_ID);

    void Promise.all(exercises.map(async progression => {
      const { data, error } = await supabase.from('workout_logs')
        .select('reps_completed, seconds_completed')
        .eq('user_id', userId)
        .eq('progression_id', progression.id)
        .gt(isTimedHold(progression) ? 'seconds_completed' : 'reps_completed', 0)
        .order('logged_at', { ascending: false })
        .limit(1)
        .abortSignal(controller.signal);
      return [progression.id, error ? null : goalFromLastLog(progression, data?.[0])] as const;
    })).then(results => {
      if (!controller.signal.aborted) setSnapshot({ userId, revision: historyRevision, goals: new Map(results) });
    });

    return () => controller.abort();
  }, [enabled, userId, historyRevision, progressions]);

  const goals = snapshot?.userId === userId && snapshot?.revision === historyRevision ? snapshot.goals : undefined;

  function goalFor(progression: Progression) {
    if (isGuest) {
      const timed = isTimedHold(progression);
      const lastLog = logs.find(log => log.progression_id === progression.id &&
        ((timed ? log.seconds_completed : log.reps_completed) ?? 0) > 0,
      );
      return goalFromLastLog(progression, lastLog);
    }
    return goals?.get(progression.id) ?? null;
  }

  return { goalFor, loading: enabled && !isGuest && !goals };
}
