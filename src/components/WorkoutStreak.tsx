import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../AppContext';
import { supabase } from '../supabase';
import { FIX_APT_SERIES_ID } from '../types';
import { countWorkoutStreak, localDayNumber } from '../workoutStreak';

function nextMidnight(date: Date): Date {
  const midnight = new Date(date);
  midnight.setHours(24, 0, 0, 0);
  return midnight;
}

async function loadWorkoutStreak(userId: string, date: Date, signal: AbortSignal): Promise<number | null> {
  const today = localDayNumber(date);
  const days = new Set<number>();
  const pageSize = 500;
  let before = nextMidnight(date).toISOString();

  while (!signal.aborted) {
    const { data, error } = await supabase.from('workout_logs')
      .select('logged_at, progressions!inner(series_id)')
      .eq('user_id', userId)
      .lt('progressions.series_id', FIX_APT_SERIES_ID)
      .lt('logged_at', before)
      .order('logged_at', { ascending: false })
      .limit(pageSize)
      .abortSignal(signal);
    if (error) return null;

    for (const log of data) days.add(localDayNumber(new Date(log.logged_at)));
    const streak = countWorkoutStreak(days, today);
    if (data.length < pageSize) return streak;

    // Logs with the same timestamp already count toward the same day.
    before = data[data.length - 1].logged_at;
    const firstMissingDay = today - streak - (days.has(today) ? 0 : 1);
    if (localDayNumber(new Date(before)) < firstMissingDay) return streak;
  }

  return null;
}

export function useLocalWorkoutDate(): Date {
  const [date, setDate] = useState(() => new Date());

  useEffect(() => {
    let midnightTimer: number;
    function scheduleMidnight(now: Date) {
      window.clearTimeout(midnightTimer);
      midnightTimer = window.setTimeout(refresh, nextMidnight(now).getTime() - now.getTime());
    }
    function refresh() {
      const now = new Date();
      setDate(now);
      scheduleMidnight(now);
    }
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') refresh();
    }

    scheduleMidnight(new Date());
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.clearTimeout(midnightTimer);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, []);

  return date;
}

export function useWorkoutStreak(): number | null | undefined {
  const { user, isGuest, logs, historyRevision, progressionRecords } = useApp();
  const userId = user?.id;
  const guestLogs = isGuest ? logs : null;
  const date = useLocalWorkoutDate();
  const [cloud, setCloud] = useState<{ userId: string; streak: number | null }>();

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    void loadWorkoutStreak(userId, date, controller.signal).then(streak => {
      if (!controller.signal.aborted) setCloud({ userId, streak });
    });
    return () => controller.abort();
  }, [userId, date, historyRevision]);

  const guestStreak = useMemo(() => {
    if (!guestLogs) return undefined;
    const mainExercises = new Set(progressionRecords
      .filter(progression => progression.series_id < FIX_APT_SERIES_ID)
      .map(progression => progression.id));
    const days = new Set<number>();
    for (const log of guestLogs) {
      if (mainExercises.has(log.progression_id)) days.add(localDayNumber(new Date(log.logged_at)));
    }
    return countWorkoutStreak(days, localDayNumber(date));
  }, [guestLogs, progressionRecords, date]);

  return isGuest ? guestStreak : cloud?.userId === userId ? cloud?.streak : undefined;
}

export function StreakIcon() {
  return <img className="workout-streak-icon" src={import.meta.env.BASE_URL + 'streak-flame.png'} alt="" />;
}

export function WorkoutStreak({ streak, compact = false }: { streak?: number | null; compact?: boolean }) {
  const duration = typeof streak === 'number' ? `${streak} ${streak === 1 ? 'day' : 'days'}` : null;
  return (
    <div
      className={compact ? 'workout-streak workout-streak-compact' : 'workout-streak'}
      role="status"
      aria-label={compact ? undefined : 'Workout streak'}
    >
      <StreakIcon />
      <div>
        {compact && <p className="workout-streak-label">Streak</p>}
        <p className="workout-streak-value">{duration ?? (streak === null ? 'Unavailable' : 'Loading…')}</p>
      </div>
    </div>
  );
}
