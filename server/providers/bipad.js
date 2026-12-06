const API_URL = 'https://bipadportal.gov.np/api/v1/earthquake/';
const ROUTE = '/api/bipad/earthquakes';
const WINDOW_DAYS = 90;
const MAX_ROWS = 1000;

/**
 * Read-only, short-cache proxy for BIPAD's documented public earthquake API.
 * The upstream API does not send browser CORS headers. The date filter keeps
 * historical archive rows from being presented as current events.
 */
export function bipadEarthquakesProxy({
  fetchImpl = (...args) => globalThis.fetch(...args),
  now = () => Date.now(),
  cacheTtlMs = 60_000,
  staleMaxMs = 6 * 60 * 60_000,
  timeoutMs = 10_000,
} = {}) {
  let cache = null;
  async function handler(req, res) {
    if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET', 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'GET only' }));
      return;
    }
    const time = now();
    if (cache && time - cache.retrievedAt < cacheTtlMs) {
      reply(res, 200, cache.payload);
      return;
    }
    const cutoff = new Date(time - WINDOW_DAYS * 86_400_000).toISOString();
    const url = new URL(API_URL);
    url.searchParams.set('event__on__gt', cutoff);
    url.searchParams.set('ordering', '-eventOn');
    url.searchParams.set('limit', String(MAX_ROWS));
    try {
      const response = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(`BIPAD HTTP ${response.status}`);
      const body = await response.json();
      if (!Array.isArray(body?.results) || body.results.length > MAX_ROWS)
        throw new Error('Malformed BIPAD earthquake response');
      const payload = {
        source: 'BIPAD',
        retrievedAt: new Date(time).toISOString(),
        stale: false,
        results: body.results,
      };
      cache = { retrievedAt: time, payload };
      reply(res, 200, payload);
    } catch (error) {
      if (cache && time - cache.retrievedAt <= staleMaxMs) {
        reply(res, 200, { ...cache.payload, stale: true });
        return;
      }
      reply(res, 502, { error: 'BIPAD earthquake feed unavailable' });
    }
  }
  return {
    name: 'bipad-earthquakes-read-only',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(ROUTE, handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use(ROUTE, handler);
    },
  };
}

function reply(res, status, body) {
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}
