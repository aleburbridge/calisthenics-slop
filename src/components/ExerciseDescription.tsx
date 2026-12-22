import { useState } from 'react';
import { exercisePhotos } from '../exercisePhotos';
import type { Progression } from '../types';
import { Modal } from './Modal';

const photoBase = import.meta.env.BASE_URL + 'images/exercises/';

export function ExerciseDescription({ progression }: { progression: Progression }) {
  const photos = exercisePhotos(progression.image_asset_name);
  const [selected, setSelected] = useState<number | null>(null);
  const close = () => setSelected(null);

  if (!photos) return <p>{progression.description}</p>;

  return (
    <div className="exercise-photos">
      {photos.map(({ file, caption }, index) => (
        <figure key={file}>
          <button
            className="exercise-photo"
            aria-label={`Enlarge ${progression.name} photo ${index + 1} of ${photos.length}`}
            aria-haspopup="dialog"
            onClick={() => setSelected(index)}
          >
            <img src={photoBase + file} alt="" onError={event => { event.currentTarget.hidden = true; }} />
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6" />
            </svg>
          </button>
          <figcaption>{caption}</figcaption>
        </figure>
      ))}
      {selected !== null && (
        <Modal titleId="photo-title" descriptionId="photo-caption" onClose={close}>
          <div className="modal-header">
            <h2 id="photo-title" className="modal-title">{progression.name}</h2>
            <button className="icon-btn" aria-label="Close photo" onClick={close}>×</button>
          </div>
          <img
            key={selected}
            className="photo-preview"
            src={photoBase + photos[selected].file}
            alt=""
            onError={event => { event.currentTarget.hidden = true; }}
          />
          <p id="photo-caption" aria-live="polite">{photos[selected].caption}</p>
          <div className="photo-navigation">
            <button className="btn btn-muted" disabled={selected === 0} onClick={() => setSelected(selected - 1)}>Previous</button>
            <span>{selected + 1} / {photos.length}</span>
            <button className="btn btn-muted" disabled={selected === photos.length - 1} onClick={() => setSelected(selected + 1)}>Next</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
