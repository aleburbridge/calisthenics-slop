import { useApp } from '../AppContext';
import { SeriesCardLink } from '../components/SeriesCardLink';
import { Leaderboard } from '../components/Leaderboard';
import { TodayWorkout } from '../components/TodayWorkout';
import { SERIES_NAMES } from '../types';

export function HomePage() {
  const { isGuest, historyRevision } = useApp();

  return (
    <div className="page">
      <div className="page-inner dashboard">
        <h1 className="page-title">Training</h1>
        <TodayWorkout />
        <section aria-labelledby="series-heading">
          <h2 className="section-heading" id="series-heading">Exercise series</h2>
          <div className="home-grid">
            {SERIES_NAMES.map((name, index) => (
              <SeriesCardLink key={name} seriesId={index + 1} />
            ))}
          </div>
        </section>
        {!isGuest && <Leaderboard key={historyRevision} />}
      </div>
    </div>
  );
}
