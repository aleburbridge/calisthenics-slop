import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { Spinner } from './Spinner';
import { useLocalWorkoutDate } from './WorkoutStreak';
import { SERIES_NAMES } from '../types';

interface LeaderboardEntry {
  username: string;
  total_score: number;
  series_1: number;
  series_2: number;
  series_3: number;
  series_4: number;
  series_5: number;
  series_6: number;
  is_current_user: boolean;
  weekly_sets: number;
  streak_days: number;
}

function SeriesDots({ steps }: { steps: number[] }) {
  return (
    <div className="leaderboard-series">
      {steps.map((step, i) => {
        const mastered = step >= 10;
        const started = step > 0;
        return (
          <div
            key={i}
            className="leaderboard-dot"
            style={{
              background: mastered ? 'var(--gold)' : started ? 'var(--primary)' : 'transparent',
              border: started ? 'none' : '1.5px solid color-mix(in srgb, var(--ink) 25%, transparent)',
            }}
            title={`${SERIES_NAMES[i]}: ${Math.min(step, 10)}/10`}
          />
        );
      })}
    </div>
  );
}

export function Leaderboard({ userId }: { userId: string }) {
  const [rows, setRows] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [needsUsername, setNeedsUsername] = useState(false);
  const date = useLocalWorkoutDate();

  useEffect(() => {
    const controller = new AbortController();
    void supabase.rpc('get_leaderboard_with_streaks', {
      viewer_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC',
    }).abortSignal(controller.signal).then(({ data, error }) => {
      if (controller.signal.aborted) return;
      setFailed(Boolean(error));
      if (data) setRows(data as LeaderboardEntry[]);
      setLoading(false);
    });
    return () => controller.abort();
  }, [date]);

  useEffect(() => {
    const controller = new AbortController();
    void supabase.from('profiles').select('username').eq('user_id', userId)
      .abortSignal(controller.signal).maybeSingle().then(({ data, error }) => {
        if (!controller.signal.aborted && !error) setNeedsUsername(!data?.username);
      });
    return () => controller.abort();
  }, [userId]);

  return (
    <section aria-labelledby="leaderboard-heading">
      <h2 className="section-heading" id="leaderboard-heading">Leaderboard</h2>
      {needsUsername && (
        <p className="subtle leaderboard-join">Set a username in Profile settings to join the leaderboard.</p>
      )}
      {loading ? (
        <div className="panel-loading"><Spinner label="Loading rankings" /></div>
      ) : failed ? (
        <p className="subtle">Couldn’t load the leaderboard.</p>
      ) : rows.length === 0 ? (
        !needsUsername && <p className="subtle">No leaderboard entries yet.</p>
      ) : (
        <div className="leaderboard-list">
          {rows.map((row, i) => {
            const steps = [row.series_1, row.series_2, row.series_3, row.series_4, row.series_5, row.series_6];
            return (
              <div key={row.username} className={`leaderboard-row${row.is_current_user ? ' is-me' : ''}`}>
                <span className={`leaderboard-rank${i < 3 ? ' top3' : ''}`}>#{i + 1}</span>
                <span className="leaderboard-name">
                  {row.username}
                  {row.weekly_sets > 0 && (
                    <span style={{ fontWeight: 400, color: 'color-mix(in srgb, var(--ink) 45%, transparent)', fontSize: 'var(--fs-sm)', marginLeft: 6 }}>
                      ({row.weekly_sets} set{row.weekly_sets !== 1 ? 's' : ''} this week)
                    </span>
                  )}
                </span>
                <SeriesDots steps={steps} />
                <span className="leaderboard-streak">
                  <span aria-hidden="true">🔥</span>
                  <span className="sr-only">Streak: </span>
                  {row.streak_days} {row.streak_days === 1 ? 'day' : 'days'}
                </span>
                <span className="leaderboard-score">
                  {row.total_score}
                  <span style={{ fontSize: 'var(--fs-sm)', color: 'color-mix(in srgb, var(--ink) 45%, transparent)', fontWeight: 400 }}>/60</span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
