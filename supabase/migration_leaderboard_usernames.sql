BEGIN;

CREATE TABLE IF NOT EXISTS public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text CHECK (username ~ '^[A-Za-z0-9_-]{3,24}$')
);

CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_unique ON public.profiles (lower(username));
CREATE INDEX IF NOT EXISTS idx_workout_logs_user_date ON public.workout_logs (user_id, logged_at DESC);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

-- Remove the legacy endpoint that used email addresses to derive display names.
DROP FUNCTION IF EXISTS public.get_leaderboard();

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
  SELECT
    p.username,
    COALESCE(SUM(LEAST(s.current_step, 10)) FILTER (WHERE s.series_id IS NOT NULL), 0)::int AS total_score,
    COALESCE(MAX(LEAST(s.current_step, 10)) FILTER (WHERE s.series_id = 1), 0) AS series_1,
    COALESCE(MAX(LEAST(s.current_step, 10)) FILTER (WHERE s.series_id = 2), 0) AS series_2,
    COALESCE(MAX(LEAST(s.current_step, 10)) FILTER (WHERE s.series_id = 3), 0) AS series_3,
    COALESCE(MAX(LEAST(s.current_step, 10)) FILTER (WHERE s.series_id = 4), 0) AS series_4,
    COALESCE(MAX(LEAST(s.current_step, 10)) FILTER (WHERE s.series_id = 5), 0) AS series_5,
    COALESCE(MAX(LEAST(s.current_step, 10)) FILTER (WHERE s.series_id = 6), 0) AS series_6,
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
  LEFT JOIN public.user_progression_status s ON s.user_id = p.user_id AND s.series_id BETWEEN 1 AND 6
  WHERE p.username IS NOT NULL
  GROUP BY p.user_id, p.username, u.created_at
  ORDER BY total_score DESC, u.created_at ASC, p.user_id
  LIMIT 50;
$$;

REVOKE ALL ON FUNCTION public.get_leaderboard_by_username() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_leaderboard_by_username() TO authenticated;

COMMIT;
