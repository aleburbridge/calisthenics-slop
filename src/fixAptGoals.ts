import { useEffect, useState } from 'react';
import { useApp } from './AppContext';
import { supabase } from './supabase';
import { FIX_APT_SERIES_ID, isTimedHold } from './types';
import type { Progression } from './types';

export interface FixAptGoal {
  reps: number | null;
  seconds: number | null;
  text: string;
}

function goalFromCompletions(progression: Progression, completions: number): FixAptGoal {
  if (progression.gate_seconds != null) {
    const seconds = progression.gate_seconds + 5 * completions;
    return { reps: null, seconds, text: seconds + 's hold' };
  }
  const reps = (progression.gate_reps ?? 10) + completions;
  return { reps, seconds: null, text: reps + ' reps' };
}

export function useFixAptGoals(enabled: boolean) {
  const { user, isGuest, logs, progressions, historyRevision } = useApp();
  const userId = user?.id;
  const [snapshot, setSnapshot] = useState<{
    userId: string;
    revision: number;
    counts: Map<string, number | null>;
  } | null>(null);

  useEffect(() => {
    if (!enabled || !userId) return;
    const controller = new AbortController();
    const exercises = progressions.filter(progression => progression.series_id === FIX_APT_SERIES_ID);

    void Promise.all(exercises.map(async progression => {
      const { count, error } = await supabase.from('workout_logs')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('progression_id', progression.id)
        .gt(isTimedHold(progression) ? 'seconds_completed' : 'reps_completed', 0)
        .abortSignal(controller.signal);
      return [progression.id, error ? null : count] as const;
    })).then(results => {
      if (!controller.signal.aborted) setSnapshot({ userId, revision: historyRevision, counts: new Map(results) });
    });

    return () => controller.abort();
  }, [enabled, userId, historyRevision, progressions]);

  const counts = snapshot?.userId === userId && snapshot?.revision === historyRevision ? snapshot.counts : undefined;

  function goalFor(progression: Progression) {
    if (isGuest) {
      const timed = isTimedHold(progression);
      const completed = logs.filter(log => log.progression_id === progression.id &&
        ((timed ? log.seconds_completed : log.reps_completed) ?? 0) > 0,
      ).length;
      return goalFromCompletions(progression, completed);
    }
    const completed = counts?.get(progression.id);
    return completed == null ? null : goalFromCompletions(progression, completed);
  }

  return { goalFor, loading: enabled && !isGuest && !counts };
}
