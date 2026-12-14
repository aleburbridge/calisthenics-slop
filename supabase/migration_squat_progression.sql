-- Apply to existing databases after migration_beginner_gates.sql.
BEGIN;

ALTER TABLE public.progressions ALTER COLUMN step_number DROP NOT NULL;
LOCK TABLE public.user_progression_status IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.progressions
        WHERE series_id = 2 AND step_number = 1 AND name = 'Shoulderstand Squats'
    ) THEN
        RETURN;
    END IF;

    -- Retain the exercise IDs referenced by existing workout logs.
    UPDATE public.progressions SET step_number = NULL
    WHERE series_id = 2 AND step_number IN (1, 7);

    -- Move each step into the free slot before moving the next one.
    FOR old_step IN 2..6 LOOP
        UPDATE public.progressions SET step_number = old_step - 1
        WHERE series_id = 2 AND step_number = old_step;
    END LOOP;

    INSERT INTO public.progressions (
        series_id, step_number, name, description, gate_value, gate_sets, gate_reps, beginner_sets, beginner_reps
    ) VALUES
        (2, 6, 'Half Wall-Supported One-Leg Squats',
         'Stand beside a wall with one hand against it for balance. Extend your free leg forward, squat halfway on your standing leg, then stand back up. Switch legs between sets.',
         '2x20', 2, 20, 1, 5),
        (2, 7, 'Wall-Supported Full One-Leg Squats',
         'Stand beside a wall with one hand against it for balance. Extend your free leg forward, squat to full depth on your standing leg, then stand back up. Switch legs between sets.',
         '2x20', 2, 20, 1, 5);

    -- Keep people on the same exercise when it still exists in the series.
    UPDATE public.user_progression_status
    SET current_step = GREATEST(1, current_step - 1),
        beginner_done = beginner_done AND current_step NOT IN (1, 7)
    WHERE series_id = 2 AND current_step <= 7;
END;
$$;

COMMIT;
