import { useEffect, useRef, useState } from 'react';
import { useApp } from '../AppContext';
import { SERIES_NAMES } from '../types';
import { Modal } from './Modal';
import { Spinner } from './Spinner';

export function DeleteHistoryDialog({ all, onBack }: { all: boolean; onBack: () => void }) {
  const app = useApp();
  const [progressionId, setProgressionId] = useState('');
  const [confirming, setConfirming] = useState(all);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; failed: boolean } | null>(null);
  const progression = app.progressionRecords.find(item => item.id === progressionId);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirming || all) cancelRef.current?.focus();
  }, [confirming, all]);

  function cancel() {
    if (deleting) return;
    if (confirming && !all) {
      setConfirming(false);
      setFeedback(null);
    } else {
      onBack();
    }
  }

  async function submit() {
    const scope = all ? { kind: 'all' } as const
      : progression ? { kind: 'progression', progressionId: progression.id } as const : null;
    if (!scope || deleting) return;
    if (!confirming) {
      if (all) return;
      setConfirming(true);
      setFeedback(null);
      return;
    }

    setDeleting(true);
    setFeedback(null);
    try {
      await app.deleteHistory(scope);
      setFeedback({
        message: all ? 'Workout history cleared and progression unlocks reset.' : 'History cleared for ' + progression?.name + '.',
        failed: false,
      });
      setProgressionId('');
      setConfirming(false);
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : 'Couldn’t delete workout history. Try again.',
        failed: true,
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal titleId="history-settings-heading" onClose={cancel}>
      <div className="modal-header">
        <h2 className="modal-title" id="history-settings-heading">{all ? 'Delete all history' : 'Delete my history'}</h2>
      </div>
      <form className="profile-actions" onSubmit={event => {
        event.preventDefault();
        void submit();
      }}>
        {confirming ? (
          <p role="status">
            {all
              ? 'Permanently delete all workout logs and reset every progression to its starting step?'
              : <>Permanently delete all workout logs for <strong>{progression?.name}</strong>?</>}
          </p>
        ) : all ? null : app.isLoadingData ? (
          <div className="panel-loading"><Spinner label="Loading exercise progressions" /></div>
        ) : app.progressions.length === 0 ? (
          <p className="subtle">No exercise progressions are available.</p>
        ) : (
          <div>
            <label className="field-label" htmlFor="history-progression">Exercise progression</label>
            <select
              className="field-input"
              id="history-progression"
              value={progressionId}
              onChange={event => {
                setProgressionId(event.target.value);
                setFeedback(null);
              }}
              required
            >
              <option value="" disabled>Choose a progression</option>
              {SERIES_NAMES.map((name, index) => {
                const progressions = app.progressionRecords.filter(item => item.series_id === index + 1);
                if (!progressions.length) return null;
                return (
                  <optgroup key={name} label={name}>
                    {progressions.map(item => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </optgroup>
                );
              })}
            </select>
          </div>
        )}

        {feedback && (
          <p role={feedback.failed ? 'alert' : 'status'} className={feedback.failed ? 'login-error' : 'login-success'}>
            {feedback.message}
          </p>
        )}

        <div className="history-actions">
          <button ref={cancelRef} type="button" className="btn btn-muted" disabled={deleting} onClick={cancel}>
            {confirming ? 'Cancel' : 'Back to profile'}
          </button>
          {(!all || confirming) && (
            <button
              type="submit"
              className={confirming ? 'btn btn-danger' : 'btn btn-primary'}
              disabled={(!all && !progression) || deleting}
              aria-busy={deleting}
              aria-label={deleting ? 'Deleting history' : undefined}
            >
              {deleting ? <Spinner /> : all ? 'Delete all history' : confirming ? 'Delete history' : 'Review deletion'}
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}
