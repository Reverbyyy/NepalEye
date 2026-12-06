import { onShutdown } from '@netlify/server';
import connect from 'connect';
import { EventEmitter } from 'node:events';
import { localProviderPlugins } from '../../server/providers/local.js';
import { standaloneVoiceTools } from '../../server/standalone/voiceTools.js';

// Keep static assets on Netlify's CDN. Only the API needs the Node runtime.
// One instance keeps the current in-memory rate limits from multiplying when
// a paid provider key is configured. Limits still reset when Netlify replaces
// an idle or aged instance; use a shared limiter for strict spend guarantees.
export const config = {
  path: ['/api', '/api/*'],
  scale: { min: 0, max: 1 },
};

const API_CSP = "default-src 'none'; sandbox";
const middlewares = connect();
const lifecycle = new EventEmitter();
const server = { middlewares, httpServer: lifecycle };

// Netlify serves the built client from its CDN. This server is the API only;
// decline everything else so a missing route can never become a fake payload.
middlewares.use((request, response, next) => {
  const pathname = String(request.url || '/').split(/[?#]/, 1)[0];
  if (!/^\/api(?:\/|$)/i.test(pathname)) return next();
  response.setHeader('Content-Security-Policy', API_CSP);
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'no-store');
  next();
});

middlewares.use('/api/health', (request, response) => {
  if (request.method !== 'GET') {
    response.statusCode = 405;
    response.setHeader('Allow', 'GET');
    response.end();
    return;
  }
  response.statusCode = 200;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(
    JSON.stringify({
      ok: true,
      service: 'nepal-eye-api',
      time: new Date().toISOString(),
    }),
  );
});

const tools = standaloneVoiceTools();
const providers = localProviderPlugins({
  realtime: { tools },
  gemini: { tools },
  // Counts and catalogs load on demand, not during a cold start.
  layerCountWarmup: false,
  // Public deployments must set keys in Netlify's environment, never through
  // an in-app endpoint that writes to the server's environment or filesystem.
  keySetup: false,
});

for (const provider of providers) {
  if (typeof provider.configureServer !== 'function') continue;
  const post = await provider.configureServer(server);
  // Match Vite's configureServer ordering for any post-registration hook.
  if (typeof post === 'function') post();
}

middlewares.use('/api', (request, response) => {
  response.statusCode = 404;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(JSON.stringify({ error: 'API route not found' }));
});

middlewares.use((request, response) => {
  response.statusCode = 404;
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.end('Not found');
});

onShutdown(() => lifecycle.emit('close'));

export default middlewares;
