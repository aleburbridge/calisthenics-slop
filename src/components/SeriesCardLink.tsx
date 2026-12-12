import { Link, useParams } from 'react-router-dom';
import { useApp } from '../AppContext';
import { TroughProgressBar } from './TroughProgressBar';
import { FIX_APT_SERIES_ID, SERIES_NAMES } from '../types';

interface Props {
  seriesId: number;
  compact?: boolean;
}

export function SeriesCardLink({ seriesId, compact }: Props) {
  const app = useApp();
  const { seriesId: routeSeriesId } = useParams();
  const isActive = routeSeriesId === String(seriesId);
  const isAlternating = seriesId === FIX_APT_SERIES_ID;
  const name = SERIES_NAMES[seriesId - 1];
  const progression = app.currentProgression(seriesId);
  const step = isAlternating ? app.currentStep(seriesId) : app.beginnerMetCount(seriesId);
  const total = isAlternating ? 2 : 10;
  const mastered = !isAlternating && app.isMastered(seriesId);
  const accent = mastered ? 'var(--gold)' : 'var(--primary)';
  const path = '/series/' + seriesId;

  if (compact) {
    return (
      <Link className="nav-link" to={path} aria-current={isActive ? 'location' : undefined}>
        <span>{name}</span>
        {!app.isLoadingData && !isAlternating && <span className="nav-count">{step}/{total}</span>}
      </Link>
    );
  }

  return (
    <Link className="series-card" to={path}>
      <div className="series-card-header">
        <h3>{name}</h3>
        <span aria-hidden="true" className="chevron">›</span>
      </div>
      <p className="series-prog-name">{progression?.name ?? 'No exercise available'}</p>
      <div className="series-meta">
        <span>{isAlternating ? 'Daily rotation' : mastered ? 'Mastered' : 'Steps unlocked'}</span>
        <span>{step} / {total}</span>
      </div>
      <TroughProgressBar value={step / total} color={accent} />
    </Link>
  );
}
