import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { version } from '../../package.json';
import { useApp } from '../AppContext';
import { SeriesCardLink } from './SeriesCardLink';
import { ConfettiOverlay } from './ConfettiOverlay';
import { LoadingScreen, Spinner } from './Spinner';
import { Modal } from './Modal';
import { ResetProgressDialog } from './ResetProgressDialog';
import { ProfileUsernameForm } from './ProfileUsernameForm';
import { useWorkoutStreak, WorkoutStreak } from './WorkoutStreak';
import { FIX_APT_SERIES_ID, SERIES_NAMES } from '../types';

function getHeader(path: string) {
  if (path === '/about') return { title: 'About', backTo: '/' };

  const history = path.match(/^(\/series\/\d+\/progression\/[^/]+)\/history$/);
  if (history) return { title: 'History', backTo: history[1] };

  const series = path.match(/^(\/series\/(\d+))(\/progression\/[^/]+)?$/);
  if (series) {
    return {
      title: SERIES_NAMES[Number(series[2]) - 1] ?? 'Exercises',
      backTo: series[3] ? series[1] : '/',
    };
  }

  return { title: 'Calisthenics Slop', backTo: null };
}

export function Layout() {
  const app = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { title, backTo } = getHeader(pathname);
  const [profilePanel, setProfilePanel] = useState<'profile' | 'reset-progress' | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const profileName = app.isGuest ? 'Guest' : app.user?.email;
  const streak = useWorkoutStreak();

  async function signOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await app.signOut();
      setProfilePanel(null);
      navigate('/', { replace: true });
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Couldn’t return to sign-in.');
    } finally {
      setSigningOut(false);
    }
  }

  const signOutButton = (
    <button
      className="btn btn-secondary sign-out"
      onClick={signOut}
      disabled={signingOut}
      aria-busy={signingOut}
      aria-label={signingOut ? 'Returning to sign-in' : undefined}
    >
      {signingOut ? <Spinner /> : app.isGuest ? 'Back to sign-in' : 'Sign out'}
    </button>
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="sidebar-brand">
          <img src={import.meta.env.BASE_URL + 'icon.png'} alt="" className="brand-icon" />
          <span>
            Calisthenics Slop
            <span className="sidebar-version">{version}</span>
          </span>
        </Link>

        <WorkoutStreak streak={streak} />

        <nav className="sidebar-nav" aria-label="Main">
          <NavLink to="/" className="nav-link nav-home" end>Home</NavLink>
          <p className="sidebar-label">Exercises</p>
          {SERIES_NAMES.slice(0, FIX_APT_SERIES_ID - 1).map((name, index) => (
            <SeriesCardLink key={name} seriesId={index + 1} compact />
          ))}
          <p className="sidebar-label">For Alex</p>
          <SeriesCardLink seriesId={FIX_APT_SERIES_ID} compact />
        </nav>

        <div className="sidebar-footer">
          <NavLink to="/about" className="nav-link">About</NavLink>
          <button className="nav-link" onClick={() => setProfilePanel('profile')}>Profile settings</button>
          {profileName && <div className="sidebar-user-email">{profileName}</div>}
          {signOutError && <p className="login-error" role="alert">{signOutError}</p>}
          {signOutButton}
        </div>
      </aside>

      <div className="main-content">
        <header className="mobile-header">
          {backTo ? (
            <Link to={backTo} className="icon-btn" aria-label={backTo === '/' ? 'Back to Home' : 'Back'}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </Link>
          ) : (
            <img src={import.meta.env.BASE_URL + 'icon.png'} alt="" className="brand-icon" />
          )}
          <span className="mobile-header-title">{title}</span>
          <WorkoutStreak streak={streak} compact />
          {!backTo && (
            <button className="icon-btn" onClick={() => setProfilePanel('profile')} aria-label="Profile settings">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </button>
          )}
        </header>

        {profilePanel && (
          <Modal titleId="profile-heading" onClose={() => setProfilePanel(null)}>
            <div className="modal-header">
              <h2 className="modal-title" id="profile-heading">Profile settings</h2>
              <button className="icon-btn" onClick={() => setProfilePanel(null)} aria-label="Close profile">×</button>
            </div>
            <div className="profile-actions">
              {profileName && <p className="sidebar-user-email">{profileName}</p>}
              {app.user && <ProfileUsernameForm key={app.user.id} userId={app.user.id} onSaved={app.refreshLeaderboard} />}
              {signOutError && <p className="login-error" role="alert">{signOutError}</p>}
              <Link to="/about" className="btn btn-muted" onClick={() => setProfilePanel(null)}>About</Link>
              <button className="btn btn-danger" onClick={() => setProfilePanel('reset-progress')}>Reset progress for all exercises</button>
              {signOutButton}
            </div>
          </Modal>
        )}
        {profilePanel === 'reset-progress' && (
          <ResetProgressDialog onClose={() => setProfilePanel('profile')} />
        )}

        <main className="main-view">
          {app.progressLoadFailed && pathname !== '/about' && (
            <div className="card empty-state" role="alert">
              <p>{app.isLoadingData ? 'Couldn’t load your progress.' : 'Couldn’t refresh your progress. Showing your last saved steps.'}</p>
              <button className="btn btn-secondary" onClick={app.retryProgress}>Try again</button>
            </div>
          )}
          {app.isLoadingData && pathname !== '/about'
            ? !app.progressLoadFailed && <LoadingScreen label="Loading exercises" />
            : <Outlet />}
        </main>
      </div>

      <ConfettiOverlay />
    </div>
  );
}
