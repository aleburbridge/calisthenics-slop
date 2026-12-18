BEGIN;

-- Each active beginner standard requires one hold or one set. Include earlier
-- practice logs and use the caller's row policies for direct app reads.
CREATE OR REPLACE VIEW public.logged_beginner_standards
WITH (security_invoker = true) AS
SELECT DISTINCT w.user_id, p.series_id, p.id AS progression_id
FROM public.workout_logs w
JOIN public.progressions p ON p.id = w.progression_id
WHERE p.series_id BETWEEN 1 AND 6 AND p.step_number IS NOT NULL
  AND (w.seconds_completed >= p.beginner_seconds
       OR (p.beginner_sets = 1 AND w.reps_completed >= p.beginner_reps));

REVOKE ALL ON public.logged_beginner_standards FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.logged_beginner_standards TO authenticated;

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
  WITH earned AS (
    SELECT user_id, series_id, progression_id FROM public.logged_beginner_standards
    UNION
    -- Keep previously earned credit even if the original logs are unavailable.
    SELECT s.user_id, p.series_id, p.id
    FROM public.user_progression_status s
    JOIN public.progressions p ON p.series_id = s.series_id
    WHERE p.series_id BETWEEN 1 AND 6
      AND (p.step_number < s.current_step OR (p.step_number = s.current_step AND s.beginner_done))
  ), series_scores AS (
    SELECT user_id, series_id, count(*)::int AS score
    FROM earned
    GROUP BY user_id, series_id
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
