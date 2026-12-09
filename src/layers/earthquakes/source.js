import { normalizeEarthquakeSnapshot } from './records.js';
const API_URL =
  'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson';
const BIPAD_URL = '/api/bipad/earthquakes';
/** Request and validate a complete USGS snapshot before it can replace displayed events. */
export function createUsgsEarthquakeSource({
  fetchImpl = (...args) => globalThis.fetch(...args),
} = {}) {
  return {
    async getSnapshot({ signal } = {}) {
      signal?.throwIfAborted();
      const response = await fetchImpl(API_URL, { signal });
      if (!response.ok) throw new Error(`USGS HTTP ${response.status}`);
      const payload = await response.json();
      signal?.throwIfAborted();
      const rows = normalizeEarthquakeSnapshot(payload);
      if (!rows) throw new Error('Malformed USGS response');
      return rows;
    },
  };
}

/** Read the recent BIPAD feed through the same-origin, read-only cache. */
export function createBipadEarthquakeSource({
  fetchImpl = (...args) => globalThis.fetch(...args),
  apiUrl = BIPAD_URL,
} = {}) {
  return {
    async getSnapshot({ signal } = {}) {
      signal?.throwIfAborted();
      const response = await fetchImpl(apiUrl, { signal });
      if (!response.ok) throw new Error(`BIPAD HTTP ${response.status}`);
      const payload = await response.json();
      signal?.throwIfAborted();
      if (!Array.isArray(payload?.results))
        throw new Error('Malformed BIPAD earthquake response');
      const features = payload.results.map((event) => {
        const point = event?.point?.coordinates;
        const id = event?.id;
        const time = Date.parse(event?.eventOn);
        if (
          !Array.isArray(point) ||
          point.length < 2 ||
          !Number.isFinite(point[0]) ||
          !Number.isFinite(point[1]) ||
          !Number.isFinite(Number(event?.magnitude)) ||
          !Number.isFinite(time) ||
          !Number.isSafeInteger(Number(id))
        )
          return null;
        return {
          id: `bipad-${Number(id)}`,
          type: 'Feature',
          geometry: { type: 'Point', coordinates: point.slice(0, 2) },
          properties: {
            mag: Number(event.magnitude),
            place: typeof event.address === 'string' ? event.address : null,
            time,
            source: 'BIPAD',
            sourceId: String(Number(id)),
          },
        };
      });
      if (features.some((feature) => feature === null))
        throw new Error('Malformed BIPAD earthquake record');
      const rows = normalizeEarthquakeSnapshot({ features });
      if (!rows) throw new Error('Malformed BIPAD earthquake snapshot');
      return rows;
    },
  };
}

/** Keep the global USGS feed and add distinct, recent Nepal BIPAD events. */
export function createNepalEarthquakeSource({ usgs, bipad } = {}) {
  const usgsSource = usgs ?? createUsgsEarthquakeSource();
  const bipadSource = bipad ?? createBipadEarthquakeSource();
  return {
    async getSnapshot(request = {}) {
      const [usgsResult, bipadResult] = await Promise.allSettled([
        usgsSource.getSnapshot(request),
        bipadSource.getSnapshot(request),
      ]);
      if (usgsResult.status === 'rejected' && bipadResult.status === 'rejected')
        throw new AggregateError(
          [usgsResult.reason, bipadResult.reason],
          'USGS and BIPAD earthquake feeds unavailable',
        );
      const globalRows =
        usgsResult.status === 'fulfilled' ? usgsResult.value : [];
      const nepalRows =
        bipadResult.status === 'fulfilled' ? bipadResult.value : [];
      const rows = [...globalRows];
      for (const event of nepalRows) {
        const duplicate = rows.some((other) => sameReportedEvent(other, event));
        if (!duplicate) rows.push(event);
      }
      return rows;
    },
  };
}

function sameReportedEvent(a, b) {
  if (!Number.isFinite(a.time) || !Number.isFinite(b.time)) return false;
  if (Math.abs(a.time - b.time) > 15 * 60_000) return false;
  if (Math.abs(a.mag - b.mag) > 0.3) return false;
  const lat = ((a.lat + b.lat) / 2) * (Math.PI / 180);
  const northKm = (a.lat - b.lat) * 111.2;
  const eastKm = (a.lon - b.lon) * 111.2 * Math.cos(lat);
  return Math.hypot(northKm, eastKm) <= 20;
}
