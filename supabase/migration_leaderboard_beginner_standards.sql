BEGIN;

CREATE OR REPLACE FUNCTION public.get_leaderboard_by_username()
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
  weekly_sets     int
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH series_scores AS (
    SELECT user_id, series_id,
           -- Match beginnerMetCount in AppContext.tsx.
           LEAST(10, GREATEST(0, current_step - CASE WHEN beginner_done THEN 0 ELSE 1 END)) AS score
    FROM public.user_progression_status
    WHERE series_id BETWEEN 1 AND 6
  )
  SELECT
    p.username,
    COALESCE(SUM(s.score), 0)::int AS total_score,
    COALESCE(MAX(s.score) FILTER (WHERE s.series_id = 1), 0) AS series_1,
    COALESCE(MAX(s.score) FILTER (WHERE s.series_id = 2), 0) AS series_2,
    COALESCE(MAX(s.score) FILTER (WHERE s.series_id = 3), 0) AS series_3,
    COALESCE(MAX(s.score) FILTER (WHERE s.series_id = 4), 0) AS series_4,
    COALESCE(MAX(s.score) FILTER (WHERE s.series_id = 5), 0) AS series_5,
    COALESCE(MAX(s.score) FILTER (WHERE s.series_id = 6), 0) AS series_6,
    p.user_id = auth.uid() AS is_current_user,
    (
      SELECT COALESCE(SUM(COALESCE(w.sets_completed, 1)), 0)::int
      FROM public.workout_logs w
      WHERE w.user_id = p.user_id
        AND w.logged_at >= (date_trunc('week', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC')
        AND w.logged_at <= now()
    ) AS weekly_sets
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.user_id
  LEFT JOIN series_scores s ON s.user_id = p.user_id
  WHERE p.username IS NOT NULL
  GROUP BY p.user_id, p.username, u.created_at
  ORDER BY total_score DESC, u.created_at ASC, p.user_id
  LIMIT 50;
$$;

REVOKE ALL ON FUNCTION public.get_leaderboard_by_username() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_by_username() TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
