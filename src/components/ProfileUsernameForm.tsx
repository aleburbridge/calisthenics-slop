import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../supabase';
import { Spinner } from './Spinner';

const usernamePattern = /^[a-zA-Z0-9_-]{3,24}$/;

export function ProfileUsernameForm({ userId, onSaved }: { userId: string; onSaved: () => void }) {
  const [savedUsername, setSavedUsername] = useState<string>();
  const [username, setUsername] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void supabase.from('profiles').select('username').eq('user_id', userId)
      .abortSignal(controller.signal).maybeSingle().then(({ data, error }) => {
        if (controller.signal.aborted) return;
        if (error) {
          setLoadFailed(true);
          return;
        }
        const currentUsername = data?.username ?? '';
        setUsername(currentUsername);
        setSavedUsername(currentUsername);
      });
    return () => controller.abort();
  }, [userId, loadAttempt]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextUsername = username.trim();
    setError('');
    setMessage('');
    if (nextUsername && !usernamePattern.test(nextUsername)) {
      setError('Use 3–24 letters, numbers, underscores, or hyphens.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('profiles').upsert({ user_id: userId, username: nextUsername || null });
      if (error) {
        setError(error.code === '23505' ? 'That username is already taken.' : 'Couldn’t save your username. Try again.');
        return;
      }
      setUsername(nextUsername);
      setSavedUsername(nextUsername);
      setMessage(nextUsername ? 'Username saved.' : 'You’re hidden from the leaderboard.');
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  if (loadFailed) {
    return (
      <div className="profile-username-form">
        <p className="login-error" role="alert">Couldn’t load your username.</p>
        <button className="btn btn-muted" onClick={() => {
          setLoadFailed(false);
          setLoadAttempt(attempt => attempt + 1);
        }}>Try again</button>
      </div>
    );
  }

  if (savedUsername === undefined) return <div className="panel-loading"><Spinner label="Loading username" /></div>;

  return (
    <form className="profile-username-form" onSubmit={save}>
      <div>
        <label className="field-label" htmlFor="profile-username">Username</label>
        <input
          className="field-input"
          id="profile-username"
          value={username}
          onChange={event => {
            setUsername(event.target.value);
            setError('');
            setMessage('');
          }}
          maxLength={24}
          disabled={saving}
          autoComplete="nickname"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="profile-username-hint"
          aria-invalid={error ? true : undefined}
        />
      </div>
      <p className="profile-username-hint" id="profile-username-hint">
        This name appears on the leaderboard. Leave it blank to hide your entry. Use 3–24 letters, numbers, underscores, or hyphens.
      </p>
      {error && <p className="login-error" role="alert">{error}</p>}
      {message && <p className="profile-username-message" role="status">{message}</p>}
      <button className="btn btn-primary" disabled={saving || username.trim() === savedUsername} aria-busy={saving}>
        {saving ? 'Saving…' : 'Save username'}
      </button>
    </form>
  );
}
