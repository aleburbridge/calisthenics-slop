import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useApp } from '../AppContext';
import { LogWorkoutModal } from '../components/LogWorkoutModal';
import { Spinner } from '../components/Spinner';
import { useFixAptGoals } from '../fixAptGoals';
import { recentSessions } from '../recentSessions';
import { beginnerGateDisplayString, FIX_APT_SERIES_ID, gateDisplayString, isTimedHold, SERIES_NAMES } from '../types';

export function ProgressionDetailPage() {
  const { seriesId, progressionId } = useParams();
  const app = useApp();
  const progression = app.progressions.find(p => p.id === progressionId);
  const isFixApt = progression?.series_id === FIX_APT_SERIES_ID;
  const aptGoals = useFixAptGoals(isFixApt);
  const knownProgressionId = progression?.id;
  const { loadLogs } = app;
  const [showLog, setShowLog] = useState(false);

  useEffect(() => {
    if (knownProgressionId) void loadLogs(knownProgressionId);
  }, [knownProgressionId, loadLogs]);

  if (!progression) {
    if (app.progressionRecords.some(p => p.id === progressionId && p.step_number === null)) {
      return <Navigate to="history" replace />;
    }
    return (
      <div className="page">
        <div className="page-inner">
          <p className="card empty-state">Exercise not found.</p>
        </div>
      </div>
    );
  }

  const inBeginner = app.isBeginnerPhase(progression);
  const ahead = !isFixApt && progression.step_number > Math.max(1, app.currentStep(progression.series_id));
  const aptGoal = isFixApt ? aptGoals.goalFor(progression) : null;
  const sessions = recentSessions(app.logs, progression.id);

  return (
    <div className="page">
      <div className="page-inner">
        <Link to={'/series/' + seriesId} className="breadcrumb">‹ {SERIES_NAMES[progression.series_id - 1]}</Link>
        <div className="detail-heading">
          {!isFixApt && (
            <div className="detail-labels">
              <span className="badge">Step {progression.step_number}</span>
              {inBeginner && <span className="badge badge-primary">Beginner unlock</span>}
              {ahead && !inBeginner && <span className="badge badge-primary">Unlocked</span>}
            </div>
          )}
          <h1 className="page-title">{progression.name}</h1>
        </div>

        <div className="exercise-content">
          {progression.image_asset_name && (
            <div className="card exercise-image">
              <img
                key={progression.image_asset_name}
                src={import.meta.env.BASE_URL + 'images/exercises/' + progression.image_asset_name + '.png'}
                alt={progression.name}
                className="prog-image"
                onError={e => { e.currentTarget.hidden = true; }}
              />
            </div>
          )}
          <div className="exercise-instructions">
            <section>
              <h2 className="section-heading">Description</h2>
              <p>{progression.description}</p>
            </section>

            <section>
              <h2 className="section-heading">{inBeginner ? 'Beginner standard' : 'Progression goal'}</h2>
              {isFixApt ? (
                <>
                  <p>{aptGoals.loading ? <Spinner label="Loading workout goal" /> : aptGoal?.text ?? 'Goal unavailable'}</p>
                  <p className="subtle">{isTimedHold(progression)
                    ? 'Aim for 5 seconds longer than your last hold.'
                    : 'Aim for 1 more rep than your last set.'}</p>
                </>
              ) : <p>{inBeginner ? beginnerGateDisplayString(progression) : gateDisplayString(progression)}</p>}
              {ahead ? (
                <p className="subtle">Your current step stays the same when you log this exercise.</p>
              ) : inBeginner && <p className="subtle">To advance after unlocking, meet the next goal. {gateDisplayString(progression)}</p>}
            </section>
          </div>
        </div>

        <section>
          <div className="section-toolbar">
            <h2 className="section-heading">Recent sessions</h2>
            <Link to="history" className="text-link">View history <span aria-hidden="true">›</span></Link>
          </div>
          {sessions.length > 0 && (
            <div className="log-list">
              {sessions.map(({ date, sets }) => (
                <div key={date.toDateString()} className="log-row">
                  <span className="log-row-date">
                    {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                  <div className="session-sets">
                    {sets.map(({ value, notes }) => (
                      <div key={value} className="session-set">
                        <span className="log-row-val">{value}</span>
                        {notes && <span className="log-row-note">{notes}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <button className="btn btn-primary detail-action" onClick={() => setShowLog(true)}>Log workout</button>
      </div>

      {showLog && <LogWorkoutModal progression={progression} aptGoal={aptGoal} loadingAptGoal={aptGoals.loading} onClose={() => setShowLog(false)} />}
    </div>
  );
}
