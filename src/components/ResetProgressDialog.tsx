import { useEffect, useRef, useState } from 'react';
import { useApp } from '../AppContext';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

export function ResetProgressDialog({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const [status, setStatus] = useState<'ready' | 'resetting' | 'done'>('ready');
  const [error, setError] = useState<string | null>(null);
  const dismissRef = useRef<HTMLButtonElement>(null);
  const resetting = status === 'resetting';
  const done = status === 'done';

  useEffect(() => {
    if (done) dismissRef.current?.focus();
  }, [done]);

  async function resetProgress() {
    if (status !== 'ready') return;
    setStatus('resetting');
    setError(null);
    try {
      await app.deleteHistory({ kind: 'all' });
      setStatus('done');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Couldn’t reset your progress. Try again.');
      setStatus('ready');
    }
  }

  return (
    <Modal
      titleId="reset-progress-heading"
      descriptionId="reset-progress-description"
      onClose={() => { if (!resetting) onClose(); }}
    >
      <div className="modal-header">
        <h2 className="modal-title" id="reset-progress-heading">Reset progress for all exercises?</h2>
      </div>
      <div className="profile-actions">
        <p id="reset-progress-description" role={done ? 'status' : undefined} className={done ? 'login-success' : undefined}>
          {done
            ? 'Workout history cleared and exercise progress reset.'
            : 'This permanently deletes all your workout logs and resets every exercise progression to its starting step.'}
        </p>
        {error && <p role="alert" className="login-error">{error}</p>}
        <div className="reset-progress-actions">
          <button ref={dismissRef} type="button" className="btn btn-muted" disabled={resetting} onClick={onClose}>
            {done ? 'Done' : 'Cancel'}
          </button>
          {!done && (
            <button type="button" className="btn btn-danger" disabled={resetting} aria-busy={resetting} onClick={resetProgress}>
              {resetting ? <Spinner label="Resetting progress" /> : 'Reset progress'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
