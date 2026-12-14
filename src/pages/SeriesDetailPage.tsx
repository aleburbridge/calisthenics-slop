import { Link, useParams } from 'react-router-dom';
import { useApp } from '../AppContext';
import { FIX_APT_SERIES_ID, SERIES_NAMES, beginnerGateDisplayString, gateDisplayString } from '../types';
import type { Progression } from '../types';
import { useFixAptGoals } from '../fixAptGoals';
import type { FixAptGoal } from '../fixAptGoals';
import { Spinner } from '../components/Spinner';

export function SeriesDetailPage() {
  const { seriesId: seriesIdStr } = useParams();
  const seriesId = Number(seriesIdStr);
  const app = useApp();
  const seriesName = SERIES_NAMES[seriesId - 1];
  const progressions = app.progressionsFor(seriesId);
  const retired = app.progressionRecords.filter(p => p.series_id === seriesId && p.step_number === null);
  const currentStep = app.currentStep(seriesId);
  const beginnerDone = app.beginnerDone(seriesId);
  const isFixApt = seriesId === FIX_APT_SERIES_ID;
  const aptGoals = useFixAptGoals(isFixApt);

  return (
    <div className="page">
      <div className="page-inner">
        <Link to="/" className="breadcrumb"><span aria-hidden="true">‹ </span>Back to Home</Link>
        <h1 className="page-title">{seriesName ?? 'Exercise series'}</h1>
        {progressions.length > 0 ? (
          <div className="step-list">
            {progressions.map(p => (
              <StepRow key={p.id} progression={p} currentStep={currentStep} beginnerDone={beginnerDone}
                aptGoal={isFixApt ? aptGoals.goalFor(p) : null} loadingAptGoal={aptGoals.loading} />
            ))}
          </div>
        ) : (
          <p className="card empty-state">{seriesName ? 'No exercises available.' : 'Exercise series not found.'}</p>
        )}
        {retired.length > 0 && (
          <details className="card detail-card">
            <summary>Previous exercise history</summary>
            <ul>
              {retired.map(p => (
                <li key={p.id}><Link to={'progression/' + p.id + '/history'} className="text-link">{p.name}</Link></li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}

function StepRow({ progression, currentStep, beginnerDone, aptGoal, loadingAptGoal }: {
  progression: Progression;
  currentStep: number;
  beginnerDone: boolean;
  aptGoal: FixAptGoal | null;
  loadingAptGoal: boolean;
}) {
  const { step_number: step, series_id: seriesId, name, id } = progression;
  const alternating = seriesId === FIX_APT_SERIES_ID;
  const beginner = !alternating && step === Math.max(1, currentStep) && !beginnerDone;
  const current = step === currentStep || beginner;
  const completed = !alternating && step < currentStep;
  const locked = !alternating && step > Math.max(1, currentStep);

  let status = null;
  if (locked) status = 'Locked';
  else if (completed) status = 'Completed';
  else if (current) status = alternating ? 'Today' : beginner ? 'Beginner' : 'Current';

  return (
    <Link to={'progression/' + id} className={'step-row' + (current ? ' current' : '')}>
      <span className="step-number">{String(step).padStart(2, '0')}</span>
      <div className="step-info">
        <h2>{name}</h2>
        {alternating ? (
          <p>{loadingAptGoal ? <Spinner label="Loading workout goal" /> : aptGoal ? 'Goal · ' + aptGoal.text : 'Goal unavailable'}</p>
        ) : !locked && (
          <p>{beginner ? beginnerGateDisplayString(progression) : gateDisplayString(progression)}</p>
        )}
      </div>
      {status && <span className={'badge' + (current ? ' badge-primary' : '')}>{status}</span>}
      <span className="chevron" aria-hidden="true">›</span>
    </Link>
  );
}
