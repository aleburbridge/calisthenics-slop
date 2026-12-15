BEGIN;

CREATE OR REPLACE FUNCTION public.get_leaderboard_with_streaks(viewer_timezone text)
RETURNS TABLE (
  username        text,
  total_score     int,
  series_1        int,
  series_2        int,
  series_3        int,
  series_4        int,
  series_5        int,
  series_6        int,
  is_current_user boolean,
  weekly_sets     int,
  streak_days     int
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT r.username, r.total_score, r.series_1, r.series_2, r.series_3,
         r.series_4, r.series_5, r.series_6, r.is_current_user, r.weekly_sets,
         streak.days
  FROM public.get_leaderboard_by_username() WITH ORDINALITY AS r
  JOIN public.profiles p ON lower(p.username) = lower(r.username)
  CROSS JOIN (SELECT (now() AT TIME ZONE viewer_timezone)::date AS today) AS calendar
  CROSS JOIN LATERAL (
    WITH RECURSIVE main_workouts AS NOT MATERIALIZED (
      SELECT w.logged_at
      FROM public.workout_logs w
      JOIN public.progressions exercise ON exercise.id = w.progression_id
      WHERE w.user_id = p.user_id AND exercise.series_id BETWEEN 1 AND 6
    ), active_days(day) AS (
      SELECT max((w.logged_at AT TIME ZONE viewer_timezone)::date)
      FROM main_workouts w
      -- Broad UTC bounds use the log index. The local date comparison handles changes at midnight.
      WHERE w.logged_at >= ((calendar.today - 2)::timestamp AT TIME ZONE 'UTC')
        AND w.logged_at < ((calendar.today + 2)::timestamp AT TIME ZONE 'UTC')
        AND (w.logged_at AT TIME ZONE viewer_timezone)::date BETWEEN calendar.today - 1 AND calendar.today

      UNION ALL

      SELECT d.day - 1
      FROM active_days d
      WHERE EXISTS (
        SELECT 1
        FROM main_workouts w
        WHERE w.logged_at >= ((d.day - 2)::timestamp AT TIME ZONE 'UTC')
          AND w.logged_at < ((d.day + 1)::timestamp AT TIME ZONE 'UTC')
          AND (w.logged_at AT TIME ZONE viewer_timezone)::date = d.day - 1
      )
    )
    SELECT count(day)::int AS days FROM active_days
  ) AS streak
  ORDER BY r.ordinality;
$$;

REVOKE ALL ON FUNCTION public.get_leaderboard_with_streaks(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_with_streaks(text) TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
