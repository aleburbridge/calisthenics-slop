import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { exercisePhotos } from '../src/exercisePhotos.ts';
import progressions from '../src/guestProgressions.json' with { type: 'json' };

test('every active exercise has photos and matching captions', () => {
  const files = new Set();
  for (const progression of progressions) {
    if (progression.step_number === null) continue;

    const photos = exercisePhotos(progression);
    const single = ['Wall-Supported Full One-Leg Squats', 'Posterior Tilt Plank'].includes(progression.name);
    assert.ok(photos?.length >= (single ? 1 : 2), progression.name);
    for (const { file, caption } of photos) {
      assert.ok(caption.trim(), file);
      files.add(file);
    }
  }
  const directory = new URL('../public/images/exercises/', import.meta.url);
  assert.deepEqual([...files].sort(), readdirSync(directory).filter(file => file.endsWith('.jpg')).sort());
});

test('wall squats show distinct depths and the chair belongs to the half squat', () => {
  const squatPhotos = step => exercisePhotos(progressions.find(p => p.series_id === 2 && p.step_number === step));
  const half = squatPhotos(6);
  const full = squatPhotos(7);
  assert.equal(half[1].file, 'squat_wall_half-2.jpg');
  assert.match(half[1].caption, /halfway.*chair/);
  assert.equal(full[0].file, 'squat_wall_full-1.jpg');
  assert.match(full[0].caption, /thigh meets your calf/);
});

test('Dead Bugs shows both sides and the plank comparison stays in one image', () => {
  const photos = step => exercisePhotos(progressions.find(p => p.series_id === 7 && p.step_number === step));
  assert.equal(photos(1).length, 3);
  assert.match(photos(1)[1].caption, /opposite leg/);
  assert.equal(photos(2).length, 1);
  assert.match(photos(2)[0].caption, /right.*left/);
});

test('unknown exercises fall back to their own description', () => {
  assert.equal(exercisePhotos({ name: 'New exercise', image_asset_name: '' }), undefined);
});
