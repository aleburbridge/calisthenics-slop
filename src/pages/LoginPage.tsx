import { useState } from 'react';
import { useApp } from '../AppContext';
import { Spinner } from '../components/Spinner';

export function LoginPage() {
  const app = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<'signIn' | 'signUp' | 'guest' | null>(null);
  const canSubmit = email.trim() !== '' && password.trim() !== '' && !pending;

  async function authenticate(action: 'signIn' | 'signUp') {
    if (!canSubmit) return;
    setPending(action);
    try {
      await app[action](email.trim(), password);
    } finally {
      setPending(null);
    }
  }

  async function startGuestSession() {
    setPending('guest');
    try {
      await app.continueAsGuest();
    } finally {
      setPending(null);
    }
  }

  return (
    <main className="login-wrap">
      <div className="login-inner">
        <div className="login-art">
          <img src={import.meta.env.BASE_URL + 'login_illustration.png'} alt="" />
        </div>
        <div className="login-panel">
          <img src={import.meta.env.BASE_URL + 'icon.png'} alt="" className="brand-icon" />
          <h1>Calisthenics Slop</h1>

          <form className="login-form" onSubmit={e => {
            e.preventDefault();
            void authenticate('signIn');
          }}>
            <div>
              <label className="field-label" htmlFor="login-email">Email</label>
              <input
                id="login-email"
                className="field-input"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                required
                onChange={e => { app.clearAuthError(); setEmail(e.target.value); }}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                className="field-input"
                type="password"
                autoComplete="current-password"
                value={password}
                required
                onChange={e => { app.clearAuthError(); setPassword(e.target.value); }}
              />
            </div>

            {app.signUpSuccess && (
              <p className="login-success" role="status">Check your email to verify your account, then sign in.</p>
            )}

            {app.authError && <p className="login-error" role="alert">{app.authError}</p>}

            <div className="login-actions">
              <button
                className="btn btn-primary"
                type="submit"
                disabled={!canSubmit}
                aria-busy={pending === 'signIn'}
                aria-label={pending === 'signIn' ? 'Signing in' : undefined}
              >
                {pending === 'signIn' ? <Spinner /> : 'Sign in'}
              </button>

              <button
                className="btn btn-muted"
                type="button"
                disabled={!canSubmit}
                aria-busy={pending === 'signUp'}
                aria-label={pending === 'signUp' ? 'Creating account' : undefined}
                onClick={e => {
                  if (e.currentTarget.form?.reportValidity()) void authenticate('signUp');
                }}
              >
                {pending === 'signUp' ? <Spinner /> : 'Create account'}
              </button>
              <button
                className="guest-link"
                type="button"
                onClick={startGuestSession}
                disabled={pending !== null}
                aria-busy={pending === 'guest'}
              >
                Continue as guest
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
