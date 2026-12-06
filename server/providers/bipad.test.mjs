import assert from 'node:assert/strict';
import test from 'node:test';
import { bipadEarthquakesProxy } from './bipad.js';

function route(options = {}) {
  let handler;
  bipadEarthquakesProxy(options).configureServer({
    middlewares: {
      use(path, next) {
        assert.equal(path, '/api/bipad/earthquakes');
        handler = next;
      },
    },
  });
  return handler;
}

async function request(handler, method = 'GET') {
  const result = { status: 200, headers: {}, body: null };
  await handler(
    { method, url: '/', headers: {} },
    {
      writeHead(status, headers) {
        result.status = status;
        result.headers = headers;
      },
      end(body) {
        result.body = body ? JSON.parse(body) : null;
      },
    },
  );
  return result;
}

test('BIPAD proxy filters to recent records and caches for one minute', async () => {
  let now = Date.UTC(2026, 11, 7);
  const urls = [];
  const handler = route({
    now: () => now,
    fetchImpl: async (url, options) => {
      urls.push(new URL(url));
      assert.equal(options.redirect, 'error');
      return Response.json({ results: [] });
    },
  });
  const first = await request(handler);
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.results, []);
  assert.equal(first.body.source, 'BIPAD');
  assert.equal(first.body.stale, false);
  assert.equal(urls[0].searchParams.get('event__on__gt'), '2026-09-08T00:00:00.000Z');
  assert.equal(urls[0].searchParams.get('limit'), '1000');
  now += 30_000;
  await request(handler);
  assert.equal(urls.length, 1);
  now += 31_000;
  await request(handler);
  assert.equal(urls.length, 2);
});

test('BIPAD proxy rejects writes and uses its bounded stale cache on failure', async () => {
  let fail = false;
  let now = Date.UTC(2026, 11, 7);
  const handler = route({
    now: () => now,
    fetchImpl: async () => {
      if (fail) throw new Error('offline');
      return Response.json({ results: [{ id: 1 }] });
    },
  });
  assert.equal((await request(handler, 'POST')).status, 405);
  assert.equal((await request(handler)).status, 200);
  fail = true;
  now += 61_000;
  const stale = await request(handler);
  assert.equal(stale.status, 200);
  assert.equal(stale.body.stale, true);
  assert.deepEqual(stale.body.results, [{ id: 1 }]);
});

test('BIPAD proxy never marks an uncached outage as an empty live feed', async () => {
  const handler = route({ fetchImpl: async () => { throw new Error('offline'); } });
  const failed = await request(handler);
  assert.equal(failed.status, 502);
  assert.equal(failed.body.error, 'BIPAD earthquake feed unavailable');
});
