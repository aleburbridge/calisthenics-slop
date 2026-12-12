import { useEffect, useRef, useState } from 'react';
import { Modal } from './Modal';
import { Spinner } from './Spinner';
import { useApp } from '../AppContext';
import type { FixAptGoal } from '../fixAptGoals';
import type { Progression } from '../types';
import { FIX_APT_SERIES_ID, beginnerGateDisplayString, calcRecommended, gateDisplayString, isTimedHold, isToday } from '../types';

interface Props {
  progression: Progression;
  aptGoal: FixAptGoal | null;
  loadingAptGoal: boolean;
  onClose: () => void;
}

export function LogWorkoutModal({ progression, aptGoal, loadingAptGoal, onClose }: Props) {
  const app = useApp();

  const isFixApt = progression.series_id === FIX_APT_SERIES_ID;
  const inBeginner = app.isBeginnerPhase(progression);
  const step = app.currentStep(progression.series_id);
  const isLocked = !isFixApt && (step === 0 ? progression.step_number > 1 : progression.step_number > step);

  const modeLabel = isLocked ? 'Practice log' : inBeginner ? 'Beginner unlock' : 'Log workout';
  const saveLabel = isLocked ? 'Save practice log' : inBeginner ? 'Attempt unlock' : 'Save workout';

  // ── Recommendation ────────────────────────────────────────────────
  // Most recent log from a previous day (not today)
  const logs = app.logs.filter(log => log.progression_id === progression.id);
  const lastPrevLog = logs.find(l => !isToday(l.logged_at));
  const isMastered = app.isMastered(progression.series_id);

  const recReps = (() => {
    if (isFixApt || isMastered || isTimedHold(progression) || !lastPrevLog?.reps_completed) return null;
    const gate = inBeginner ? progression.beginner_reps : progression.gate_reps;
    if (!gate) return null;
    return calcRecommended(lastPrevLog.reps_completed, gate);
  })();

  const recSecs = (() => {
    if (isFixApt || isMastered || !isTimedHold(progression) || !lastPrevLog?.seconds_completed) return null;
    const gate = inBeginner ? progression.beginner_seconds : progression.gate_seconds;
    if (!gate) return null;
    return calcRecommended(lastPrevLog.seconds_completed, gate);
  })();

  // ── Reps ──────────────────────────────────────────────────────────
  // Seed slider to last set's reps once logs arrive (only if user hasn't touched slider)
  const lastLogReps = logs[0]?.reps_completed ?? null;
  const defaultReps = aptGoal?.reps ?? lastLogReps;
  const maxReps = isFixApt ? Math.max(50, aptGoal?.reps ?? 0, lastLogReps ?? 0) : 50;
  const [reps, setReps] = useState(aptGoal?.reps ?? 1);
  const [repsTouched, setRepsTouched] = useState(false);

  useEffect(() => {
    if (!repsTouched && defaultReps != null) setReps(defaultReps);
  }, [defaultReps, repsTouched]);

  // ── Timer ─────────────────────────────────────────────────────────
  const [accumulated, setAccumulated] = useState(0);
  const [running, setRunning] = useState(false);
  const [manualSecs, setManualSecs] = useState('');
  const startRef = useRef<number>(0);
  const rafRef = useRef<number>(0);
  const [displaySecs, setDisplaySecs] = useState(0);

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      setDisplaySecs(accumulated + Math.floor((Date.now() - startRef.current) / 1000));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [running, accumulated]);

  const currentSeconds = running
    ? accumulated + Math.floor((Date.now() - startRef.current) / 1000)
    : accumulated;

  function startTimer() { startRef.current = Date.now(); setRunning(true); }
  function pauseTimer() {
    if (!running) return;
    setAccumulated(a => a + Math.floor((Date.now() - startRef.current) / 1000));
    setRunning(false);
  }
  function resetTimer() {
    cancelAnimationFrame(rafRef.current);
    setRunning(false);
    setAccumulated(0);
    setDisplaySecs(0);
    setManualSecs('');
  }

  const timerSecs = isTimedHold(progression) ? currentSeconds : displaySecs;
  const mm = String(Math.floor(timerSecs / 60)).padStart(2, '0');
  const ss = String(timerSecs % 60).padStart(2, '0');
  const canSave = !isFixApt || !isTimedHold(progression) || currentSeconds > 0;

  // ── Save ──────────────────────────────────────────────────────────
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!canSave || saving) return;
    setSaving(true);
    setError(null);
    try {
      if (isTimedHold(progression)) {
        pauseTimer();
        await app.saveWorkout(progression, null, null, accumulated + (running ? Math.floor((Date.now() - startRef.current) / 1000) : 0), null);
      } else {
        await app.saveWorkout(progression, 1, reps, null, null);
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    }
    setSaving(false);
  }

  // ── Gate hint ─────────────────────────────────────────────────────
  const targetSets = inBeginner ? progression.beginner_sets : progression.gate_sets;
  const targetReps = inBeginner ? progression.beginner_reps : progression.gate_reps;
  const targetSecs = inBeginner ? progression.beginner_seconds : progression.gate_seconds;

  const repsMet = targetReps != null && reps >= targetReps;
  const secsMet = targetSecs != null && currentSeconds >= targetSecs;

  return (
    <Modal titleId="workout-modal-title" onClose={() => { if (!saving) onClose(); }}>
      <div className="modal-header">
        <h2 className="modal-title" id="workout-modal-title">{modeLabel}</h2>
        <button
          className="icon-btn"
          aria-label="Close workout log"
          onClick={onClose}
          disabled={saving}
        >
          ×
        </button>
      </div>

      {/* Title block */}
      <div style={{
        background: inBeginner ? 'color-mix(in srgb, var(--primary) 8%, var(--surface))' : 'var(--surface)',
        borderRadius: 'var(--radius)',
        padding: 16,
        margin: 16,
      }}>
        <div className="modal-exercise-name">{progression.name}</div>
        <div style={{ fontSize: 'var(--fs-sm)', color: isLocked ? 'color-mix(in srgb, var(--ink) 60%, transparent)' : 'var(--primary)', marginTop: 4 }}>
          {isFixApt
            ? loadingAptGoal ? <Spinner label="Loading workout goal" /> : aptGoal ? 'Goal · ' + aptGoal.text : 'Goal unavailable'
            : inBeginner ? beginnerGateDisplayString(progression) : gateDisplayString(progression)}
        </div>
      </div>

      {/* Input */}
      {isTimedHold(progression) ? (
        <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div className="stopwatch-display" style={{ color: running ? 'var(--primary)' : 'var(--ink)' }}>
              {mm}:{ss}
            </div>
            <div className="stopwatch-controls" style={{ marginTop: 8 }}>
              <button
                className="stopwatch-btn stopwatch-btn-main"
                style={{ background: running ? 'var(--ink)' : 'var(--primary)' }}
                onClick={() => running ? pauseTimer() : startTimer()}
              >
                {running ? 'Stop' : accumulated > 0 ? 'Resume' : 'Start'}
              </button>
              <button className="stopwatch-btn stopwatch-btn-reset" onClick={resetTimer}>Reset</button>
            </div>
          </div>

          {recSecs != null && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: 'color-mix(in srgb, var(--gold) 18%, var(--surface))', borderRadius: 'var(--radius)' }}>
              <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--gold)', fontWeight: 700 }}>Suggested</span>
              <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--ink)' }}>
                {recSecs}s hold · +30% from last session
              </span>
            </div>
          )}

          <div>
            <label className="field-label" htmlFor="hold-seconds">Or enter seconds manually</label>
            <input
              className="field-input"
              type="number"
              id="hold-seconds"
              inputMode="numeric"
              placeholder="e.g. 120"
              value={manualSecs}
              onChange={e => {
                setManualSecs(e.target.value);
                const n = parseInt(e.target.value);
                if (!isNaN(n)) setAccumulated(n);
              }}
            />
          </div>

          {!isFixApt && !isLocked && targetSecs != null && (
            <div className="gate-hint">
              <div className="gate-hint-bar" style={{ background: secsMet ? 'var(--primary)' : 'color-mix(in srgb, var(--ink) 20%, transparent)' }} />
              <div>
                <div style={{ fontSize: 'var(--fs-sm)', color: 'color-mix(in srgb, var(--ink) 75%, transparent)' }}>
                  {inBeginner ? 'Unlock' : 'Target'} · {targetSecs}s hold
                </div>
                <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: secsMet ? 'var(--primary)' : 'color-mix(in srgb, var(--ink) 60%, transparent)' }}>
                  {secsMet ? (inBeginner ? 'Beginner standard met' : 'Progression standard met') : `${targetSecs - currentSeconds}s to go`}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 }}>
              <label className="field-label" htmlFor="set-reps">Reps in this set</label>
              <span className="rep-display">{reps}</span>
            </div>
            <input
              type="range"
              id="set-reps"
              min={1}
              max={maxReps}
              step={1}
              value={reps}
              onChange={e => { setRepsTouched(true); setReps(Number(e.target.value)); }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <span style={{ fontSize: 'var(--fs-sm)', color: 'color-mix(in srgb, var(--ink) 55%, transparent)' }}>1</span>
              <span style={{ fontSize: 'var(--fs-sm)', color: 'color-mix(in srgb, var(--ink) 55%, transparent)' }}>{maxReps}</span>
            </div>
          </div>

          {recReps != null && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: 'color-mix(in srgb, var(--gold) 18%, var(--surface))', borderRadius: 'var(--radius)' }}>
              <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--gold)', fontWeight: 700 }}>Suggested</span>
              <span style={{ fontSize: 'var(--fs-sm)', color: 'var(--ink)' }}>
                {recReps} reps · +30% from last session
              </span>
            </div>
          )}

          {!isFixApt && !isLocked && targetSets != null && targetReps != null && (
            <div className="gate-hint">
              <div className="gate-hint-bar" style={{ background: repsMet ? 'var(--primary)' : 'color-mix(in srgb, var(--ink) 20%, transparent)' }} />
              <div>
                <div style={{ fontSize: 'var(--fs-sm)', color: 'color-mix(in srgb, var(--ink) 75%, transparent)' }}>
                  {inBeginner ? 'Unlock' : 'Target'} · {targetSets} × {targetReps} reps today
                </div>
                <div style={{ fontSize: 'var(--fs-sm)', fontWeight: 700, color: repsMet ? 'var(--primary)' : 'color-mix(in srgb, var(--ink) 60%, transparent)' }}>
                  {repsMet ? 'This set qualifies' : `${targetReps - reps} reps to qualify`}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {isLocked && (
        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start', padding: '12px 16px 0', color: 'color-mix(in srgb, var(--ink) 55%, transparent)', fontSize: 'var(--fs-sm)' }}>
          <span>Complete your current step to unlock this exercise.</span>
        </div>
      )}

      {error && (
        <div role="alert" style={{ color: 'var(--danger)', fontSize: 'var(--fs-sm)', padding: '12px 16px 0' }}>
          {error}
        </div>
      )}

      <div style={{ padding: '24px 16px 0' }}>
        <button className="btn btn-primary" onClick={save} disabled={saving || !canSave} aria-busy={saving} aria-label={saving ? 'Saving workout' : undefined}>
          {saving ? <Spinner /> : saveLabel}
        </button>
      </div>
    </Modal>
  );
}
