import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { exercisePhotos } from '../src/exercisePhotos.ts';
import progressions from '../src/guestProgressions.json' with { type: 'json' };

test('every active exercise has a complete photo sequence with captions', () => {
  const files = new Set();
  for (const progression of progressions) {
    if (progression.step_number === null) continue;

    const photos = exercisePhotos(progression);
    assert.ok(photos?.length >= 2, progression.name);
    for (const { file, caption } of photos) {
      assert.ok(caption.trim(), file);
      files.add(file);
    }
  }
  const directory = new URL('../public/images/exercises/', import.meta.url);
  assert.deepEqual([...files].sort(), readdirSync(directory).filter(file => file.endsWith('.jpg')).sort());
});

test('wall squats share a starting position and show different depths', () => {
  const squatPhotos = step => exercisePhotos(progressions.find(p => p.series_id === 2 && p.step_number === step));
  const half = squatPhotos(6);
  const full = squatPhotos(7);
  assert.deepEqual(half[0], full[0]);
  assert.equal(half[1].file, 'squat_wall-half.jpg');
  assert.equal(full[1].file, 'squat_wall-full.jpg');
  assert.match(half[1].caption, /halfway/);
  assert.match(full[1].caption, /thigh meets your calf/);
});

test('unknown exercises fall back to their own description', () => {
  assert.equal(exercisePhotos({ name: 'New exercise', image_asset_name: '' }), undefined);
});
