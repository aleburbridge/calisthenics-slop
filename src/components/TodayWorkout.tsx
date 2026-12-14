import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { useApp } from '../AppContext';
import { calcRecommended, FIX_APT_SERIES_ID, isTimedHold, SERIES_NAMES } from '../types';
import type { Progression } from '../types';

interface Rec {
  seriesId: number;
  progression: Progression;
  reps: number | null;   // null when no previous log exists yet
  secs: number | null;
  pctChange: number | null; // % change from last session, null if no prior log
}

export function TodayWorkout() {
  const app = useApp();
  const { progressionRecords, historyRevision, currentProgression, isMastered } = app;
  const guestLogs = app.isGuest ? app.logs : null;
  const [rec, setRec] = useState<Rec | null>(null);

  useEffect(() => {
    if (progressionRecords.length === 0) return;
    let active = true;

    async function load() {
      let lastSeriesId: number | undefined;
      if (guestLogs) {
        const regularProgressions = new Map(progressionRecords
          .filter(progression => progression.series_id !== FIX_APT_SERIES_ID)
          .map(progression => [progression.id, progression.series_id]));
        const lastLog = guestLogs.find(log => regularProgressions.has(log.progression_id));
        if (lastLog) lastSeriesId = regularProgressions.get(lastLog.progression_id);
      } else {
        const { data } = await supabase
          .from('workout_logs')
          .select('logged_at, progressions!inner(series_id)')
          .neq('progressions.series_id', FIX_APT_SERIES_ID)
          .order('logged_at', { ascending: false })
          .limit(1);
        const latest = data?.[0] as { progressions: { series_id: number } | null } | undefined;
        lastSeriesId = latest?.progressions?.series_id;
      }
      if (!lastSeriesId) return null;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayISO = today.toISOString();
      const lastProgression = currentProgression(lastSeriesId);
      let continueSeries = false;

      if (lastProgression && !isMastered(lastSeriesId)) {
        let count: number;
        if (guestLogs) {
          count = guestLogs.filter(log =>
            log.progression_id === lastProgression.id && log.logged_at >= todayISO,
          ).length;
        } else {
          const { data } = await supabase
            .from('workout_logs')
            .select('id')
            .eq('progression_id', lastProgression.id)
            .gte('logged_at', todayISO);
          count = data?.length ?? 0;
        }
        continueSeries = count > 0 && count < (lastProgression.gate_sets ?? 3);
      }

      const seriesId = continueSeries ? lastSeriesId : (lastSeriesId % 6) + 1;
      const progression = currentProgression(seriesId);
      if (!progression || isMastered(seriesId)) return null;

      let previous: { reps_completed: number | null; seconds_completed: number | null } | undefined;
      if (guestLogs) {
        previous = guestLogs.find(log => log.progression_id === progression.id && log.logged_at < todayISO);
      } else {
        const { data } = await supabase
          .from('workout_logs')
          .select('reps_completed, seconds_completed')
          .eq('progression_id', progression.id)
          .lt('logged_at', todayISO)
          .order('logged_at', { ascending: false })
          .limit(1);
        previous = data?.[0];
      }

      const timed = isTimedHold(progression);
      const gate = timed ? progression.gate_seconds : progression.gate_reps;
      const baseline = timed ? progression.beginner_seconds : progression.beginner_reps;
      const previousValue = timed ? previous?.seconds_completed : previous?.reps_completed;
      if (gate == null) return null;

      const target = previousValue ? calcRecommended(previousValue, gate) : (baseline ?? gate);
      const pctChange = previousValue && target ? Math.round(((target - previousValue) / previousValue) * 100) : null;
      return { seriesId, progression, reps: timed ? null : target, secs: timed ? target : null, pctChange };
    }

    void load().then(next => {
      if (active) setRec(next);
    });
    return () => { active = false; };
  }, [progressionRecords, guestLogs, historyRevision, currentProgression, isMastered]);

  if (!rec) return null;

  const seriesName = SERIES_NAMES[rec.seriesId - 1];
  const pctLabel = rec.pctChange != null
    ? `${rec.pctChange > 0 ? '+' : ''}${rec.pctChange}% from last session`
    : null;

  return (
    <section aria-labelledby="suggested-workout-heading">
      <h2 className="section-heading" id="suggested-workout-heading">Suggested workout for today</h2>
      <Link to={'/series/' + rec.seriesId} className="workout-feature">
        <div>
          <h3>{rec.progression.name}</h3>
          <p>{seriesName} · Step {rec.progression.step_number}</p>
        </div>
        <div className="workout-feature-count">
          <strong>{rec.secs != null ? `3 × ${rec.secs}s` : `3 × ${rec.reps}`}</strong>
          {pctLabel && <span>{pctLabel}</span>}
        </div>
        <span className="chevron" aria-hidden="true">›</span>
      </Link>
    </section>
  );
}
