import { exercisePhotos } from '../exercisePhotos';
import type { Progression } from '../types';

const photoBase = import.meta.env.BASE_URL + 'images/exercises/';

export function ExerciseDescription({ progression }: { progression: Progression }) {
  const photos = exercisePhotos(progression);
  if (!photos) return <p>{progression.description}</p>;

  return (
    <div className="exercise-photos">
      {photos.map(({ file, caption }) => (
        <figure key={file}>
          <img src={photoBase + file} alt="" onError={event => { event.currentTarget.hidden = true; }} />
          <figcaption>{caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
