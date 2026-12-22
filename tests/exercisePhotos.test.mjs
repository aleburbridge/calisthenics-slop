import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import { exercisePhotos } from '../src/exercisePhotos.ts';
import progressions from '../src/guestProgressions.json' with { type: 'json' };

test('every exercise photo has a matching caption and active exercise', () => {
  const files = [];
  for (const { image_asset_name: asset, step_number, series_id } of progressions) {
    if (step_number === null || series_id === 7 || !asset) continue;

    const photos = exercisePhotos(asset);
    assert.ok(photos?.length >= 2, asset);
    for (const { file, caption } of photos) {
      assert.ok(caption.trim(), file);
      files.push(file);
    }
  }
  const directory = new URL('../public/images/exercises/', import.meta.url);
  assert.deepEqual(files.sort(), readdirSync(directory).filter(file => file.endsWith('.jpg')).sort());
});

test('custom exercises keep their own descriptions', () => {
  for (const key of ['', null, 'fixapt_01', 'fixapt_02']) {
    assert.equal(exercisePhotos(key), undefined);
  }
});
