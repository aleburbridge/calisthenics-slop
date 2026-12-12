import { useApp } from '../AppContext';
import { SeriesCardLink } from '../components/SeriesCardLink';
import { Leaderboard } from '../components/Leaderboard';
import { TodayWorkout } from '../components/TodayWorkout';
import { FIX_APT_SERIES_ID, SERIES_NAMES } from '../types';

export function HomePage() {
  const { isGuest, user, historyRevision, leaderboardRevision } = useApp();

  return (
    <div className="page">
      <div className="page-inner dashboard">
        <h1 className="page-title">Training</h1>
        <TodayWorkout />
        <section aria-labelledby="series-heading">
          <h2 className="section-heading" id="series-heading">Exercise series</h2>
          <div className="home-grid">
            {SERIES_NAMES.slice(0, FIX_APT_SERIES_ID - 1).map((name, index) => (
              <SeriesCardLink key={name} seriesId={index + 1} />
            ))}
          </div>
        </section>
        <section aria-labelledby="for-alex-heading">
          <h2 className="section-heading" id="for-alex-heading">For Alex</h2>
          <div className="home-grid">
            <SeriesCardLink seriesId={FIX_APT_SERIES_ID} />
          </div>
        </section>
        {!isGuest && <Leaderboard key={`${user?.id}:${historyRevision}:${leaderboardRevision}`} />}
      </div>
    </div>
  );
}
