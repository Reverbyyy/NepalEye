import { admitSameSiteRequest } from '../../../src/localRequestGate.mjs';
import { getContext } from '@netlify/server';

/**
 * Return request metadata supplied by Netlify Server's trusted request context.
 * This is available only while handling a Netlify Server request; local and
 * self-hosted runs fall back to the Node request as before. In particular,
 * never infer trust from the presence or value of a forwarding header.
 * @returns {{hostHeader: string, protocol: string}|null}
 */
function netlifyRequestAuthority() {
  try {
    const context = getContext();
    let url = context?.url;
    // Netlify Dev forwards requests to an internal loopback server, so its
    // context URL names that internal port. The local site's URL is the
    // browser-facing authority in that case. Deployed requests use the
    // original request URL, which also handles custom domains and previews.
    if (
      url instanceof URL &&
      ['localhost', '127.0.0.1', '::1'].includes(url.hostname) &&
      context?.site?.url
    ) {
      url = new URL(context.site.url);
    }
    if (!(url instanceof URL) || !['http:', 'https:'].includes(url.protocol))
      return null;
    return { hostHeader: url.host, protocol: url.protocol };
  } catch {
    return null;
  }
}

/**
 * Cross-site request gate for cost-bearing and log endpoints. Feeds the
 * request to the pure, unit-tested `admitSameSiteRequest` and answers 403
 * itself when the request is refused. Returns true when it has already
 * responded (the caller returns); false when the handler should continue.
 * Refuses cross-site browser requests (foreign or opaque Origin and a
 * Sec-Fetch-Site other than same-origin/none). Local/self-hosted calls also
 * refuse proxy headers; Netlify calls use its trusted request URL instead.
 * Loopback tools and the HOST=0.0.0.0 LAN opt-in keep working.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @returns {boolean} True when a 403 was sent.
 */
export function admitSameSite(req, res) {
  const platform = netlifyRequestAuthority();
  const verdict = admitSameSiteRequest({
    hostHeader: platform?.hostHeader || req.headers?.host,
    protocol:
      platform?.protocol || (req.socket?.encrypted ? 'https:' : 'http:'),
    origin: req.headers?.origin,
    secFetchSite: req.headers?.['sec-fetch-site'],
    // Netlify's context is platform supplied, unlike request headers. Its URL
    // gives us the public authority, so browser checks stay strict behind TLS
    // termination without trusting client-controlled X-Forwarded-* values.
    proxyHeaders: platform ? {} : req.headers || {},
  });
  if (verdict.ok) return false;
  res.statusCode = verdict.status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ error: verdict.error }));
  return true;
}

/**
 * Wrap a middleware handler so cross-site requests are refused with 403
 * before the handler runs. Loopback tools and same-origin browser requests
 * pass straight through.
 * @param {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next?: Function) => unknown} handler
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next?: Function) => unknown}
 */
export function sameSiteGated(handler) {
  return (req, res, next) => {
    if (admitSameSite(req, res)) return undefined;
    return handler(req, res, next);
  };
}

/**
 * Proxy header values arrive client-controlled; read one only when it is a
 * single scheme token, never a comma-separated chain.
 * @param {import('node:http').IncomingMessage} req
 * @returns {'http:'|'https:'}
 */
function forwardedProtocol(req) {
  if (req.socket?.encrypted) return 'https:';
  const proto = String(req.headers?.['x-forwarded-proto'] || '')
    .trim()
    .toLowerCase();
  return proto === 'https' ? 'https:' : 'http:';
}

/**
 * Cross-site gate for keyless routes the map needs in order to render
 * (`/api/terrain/heights`, `/api/overpass`). It refuses the same cross-site browser shapes as
 * `admitSameSite` (a `Sec-Fetch-Site` other than same-origin/none, a foreign
 * or opaque `Origin`) but does not refuse reverse-proxy forwarding headers:
 * those protect credentials and spend, which a keyless route has neither of,
 * and refusing them would break rendering for an instance served behind the
 * reverse proxy the README documents. A single `X-Forwarded-Proto` supplies
 * the scheme an `Origin` is compared against on self-hosted proxies; Netlify
 * uses its trusted request context. That header cannot be attached
 * to a cross-site browser request without a CORS preflight this server never
 * answers, and `Sec-Fetch-Site` is still enforced regardless.
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @returns {boolean} True when a 403 was sent.
 */
export function admitSameSiteKeyless(req, res) {
  const platform = netlifyRequestAuthority();
  const verdict = admitSameSiteRequest({
    hostHeader: platform?.hostHeader || req.headers?.host,
    protocol: platform?.protocol || forwardedProtocol(req),
    origin: req.headers?.origin,
    secFetchSite: req.headers?.['sec-fetch-site'],
    proxyHeaders: {},
  });
  if (verdict.ok) return false;
  res.statusCode = verdict.status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify({ error: verdict.error }));
  return true;
}
