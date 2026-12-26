import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../AppContext';
import { lastWorkout, loadSessionLogs } from '../recentSessions';
import { supabase } from '../supabase';
import { Spinner } from './Spinner';

export function LastWorkout() {
  const { user, isGuest, logs, progressionRecords, workoutDay, historyRevision, leaderboardRevision } = useApp();
  const userId = user?.id;
  const [cloudWorkout, setCloudWorkout] = useState<ReturnType<typeof lastWorkout> | 'error'>();

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    void loadSessionLogs(async (offset, size) => {
      const { data } = await supabase.from('workout_logs')
        .select('*')
        .eq('user_id', userId)
        .lt('logged_at', workoutDay.toISOString())
        .order('logged_at', { ascending: false })
        .order('id', { ascending: false })
        .range(offset, offset + size - 1)
        .abortSignal(controller.signal)
        .throwOnError();
      return data;
    }, 'last').then(entries => {
      if (!controller.signal.aborted) setCloudWorkout(lastWorkout(entries, workoutDay));
    }).catch(() => {
      if (!controller.signal.aborted) setCloudWorkout('error');
    });
    return () => controller.abort();
  }, [userId, workoutDay, historyRevision, leaderboardRevision]);

  const workout = isGuest ? lastWorkout(logs, workoutDay) : cloudWorkout;
  return (
    <section aria-labelledby="last-workout-heading">
      <div className="section-toolbar">
        <h2 className="section-heading" id="last-workout-heading">Last workout</h2>
        {workout && workout !== 'error' && (
          <time className="subtle" dateTime={workout.date.toISOString()}>
            {workout.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </time>
        )}
      </div>
      {workout === undefined ? (
        <Spinner label="Loading last workout" />
      ) : workout === 'error' ? (
        <p className="subtle">Couldn’t load your last workout.</p>
      ) : !workout ? (
        <p className="subtle">No previous workouts yet.</p>
      ) : (
        workout.exercises.map(({ progressionId, sets }) => {
          const exercise = progressionRecords.find(p => p.id === progressionId);
          return (
            <div className="last-workout-row" key={progressionId}>
              {exercise ? (
                <Link className="text-link" to={`/series/${exercise.series_id}/progression/${exercise.id}`}>
                  {exercise.name}
                </Link>
              ) : <span>Unknown exercise</span>}
              <div className="last-workout-sets">
                {sets.map(value => <span key={value}>{value}</span>)}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
