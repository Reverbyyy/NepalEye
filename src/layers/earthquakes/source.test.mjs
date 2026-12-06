import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createBipadEarthquakeSource,
  createNepalEarthquakeSource,
} from './source.js';

const bipadRecord = {
  id: 17,
  point: { type: 'Point', coordinates: [85.32, 27.71] },
  magnitude: 4.2,
  address: 'Kathmandu',
  eventOn: '2026-12-01T12:00:00+05:45',
};

test('BIPAD source normalizes dated Nepal reports and preserves source identity', async () => {
  const source = createBipadEarthquakeSource({
    fetchImpl: async (url, { signal }) => {
      assert.equal(url, '/api/bipad/earthquakes');
      assert.ok(signal);
      return Response.json({ results: [bipadRecord] });
    },
  });
  assert.deepEqual(await source.getSnapshot({ signal: new AbortController().signal }), [
    {
      stableId: 'bipad-17',
      usgsId: null,
      lon: 85.32,
      lat: 27.71,
      depthKm: null,
      mag: 4.2,
      place: 'Kathmandu',
      time: Date.parse(bipadRecord.eventOn),
      source: 'BIPAD',
      sourceId: '17',
    },
  ]);
});

test('combined source keeps USGS events when BIPAD is unavailable', async () => {
  const usgs = { stableId: 'us1', usgsId: 'us1', time: 1000, mag: 4, lat: 0, lon: 0 };
  const source = createNepalEarthquakeSource({
    usgs: { getSnapshot: async () => [usgs] },
    bipad: { getSnapshot: async () => { throw new Error('offline'); } },
  });
  assert.deepEqual(await source.getSnapshot(), [usgs]);
});

test('combined source removes duplicate BIPAD reports near a USGS event', async () => {
  const usgs = { stableId: 'us1', usgsId: 'us1', time: 1_000_000, mag: 4, lat: 27.7, lon: 85.3 };
  const duplicate = { ...usgs, stableId: 'bipad-1', source: 'BIPAD', sourceId: '1', usgsId: 'bipad-1', lat: 27.71, lon: 85.31 };
  const source = createNepalEarthquakeSource({
    usgs: { getSnapshot: async () => [usgs] },
    bipad: { getSnapshot: async () => [duplicate] },
  });
  assert.deepEqual(await source.getSnapshot(), [usgs]);
});
