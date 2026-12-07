# Deploy NEPAL EYE to Netlify

This repository builds the frontend as static assets and runs `/api/*` through
the Node API entry in `netlify/server/index.mjs`. Netlify serves the globe from
its CDN; the API keeps the application's live-data routes connected. The
`netlify.toml` file selects `npm run build`, publishes `dist/`, and pins Node.js
24.22.1. The API entry is restricted to `/api` routes and disables the local
provider-key setup endpoint.

## Important hosting limit

The API uses [Netlify Server](https://docs.netlify.com/build/server/), which is
currently an **Early Access** feature. Its instances can stop after five idle
minutes and are replaced after eight hours. This setup is suitable for a
low-volume preview or launch. If the site needs a production uptime commitment,
high traffic, or hard API-spend guarantees, keep the frontend on Netlify and
host the Node API on a stable service with a shared rate limiter and provider
budgets.

## Deploy through Netlify

1. Push this repository to a Git provider and import it from Netlify. Keep the
   repository root as the base directory. Netlify reads `netlify.toml` and
   builds both the static frontend and the API server.
2. For a local deploy preview, use Node.js 24.22.1 (or a supported Node 26
   release) and run:

   ```powershell
   npm ci
   npx netlify-cli@27.17.0 dev
   ```

   Open the local URL printed by the CLI. This exercises Netlify's local
   routing and the API server together.

3. For a CLI deploy, authenticate and link the site once, then deploy a
   preview. Promote only after checking it:

   ```powershell
   npx netlify-cli@27.17.0 login
   npx netlify-cli@27.17.0 link
   npx netlify-cli@27.17.0 deploy --build
   ```

   Open the preview URL and check `/api/health`, the globe, and the layers you
   expect to use. Then deploy production:

   ```powershell
   npx netlify-cli@27.17.0 deploy --build --prod
   ```

   A Git-connected site can instead deploy previews on branch pushes and
   publish production from its configured production branch.

Do **not** use Netlify's manual drag-and-drop of only the `dist/` folder for
this application. That uploads the browser assets but omits the API process,
so live-data endpoints will be unavailable. Netlify Server is included by the
Git or CLI deploy workflow.

## Provider credentials

The app can start without provider keys; feeds that are not connected or
configured should remain unavailable/Coming Soon. Add only credentials for
services you intend to offer, under **Site configuration → Environment
variables**. Keep server credentials in Netlify's runtime environment and
never commit `.env` files.

These values are intentionally embedded in the browser bundle by the existing
build when configured: `GOOGLE_MAPS_API_KEY`, `CESIUM_ION_TOKEN`, and
`MAPILLARY_CLIENT_TOKEN`. Treat them as public keys: restrict each key to the
production site referrer and only the APIs it needs. Do not put a private key
in any `VITE_*` variable.

Server credentials such as `OPENAI_API_KEY`, `GEMINI_API_KEY`,
`GOOGLE_MAPS_SERVER_API_KEY`, `OPENSKY_CLIENT_SECRET`, and `AISSTREAM_API_KEY`
stay server-side. Optional paid services can incur charges. The API has
per-client, in-memory throttles and the Netlify server is capped at one
instance so its current limits do not multiply through scale-out. Those
throttles reset when the instance restarts and are not billing caps; set
provider-side quotas and budget alerts before adding paid credentials.

The local **POWER UP** key editor is intentionally absent from this public
adapter. Configure deployment keys in Netlify instead. Do not set provider
secrets as browser-visible build values.

## Release checks

After a deploy, check:

- `https://<your-site>/` loads over HTTPS and the globe opens over Nepal.
- `https://<your-site>/api/health` returns JSON with `ok: true`.
- An unknown endpoint such as `/api/not-a-route` returns HTTP 404.
- An unconfigured provider reports unavailable or Coming Soon instead of
  showing a demo feed.
- Browser devtools show no failed API requests for the layers you intend to
  advertise, and no provider secret appears in downloaded JavaScript.

## Rollback

Use Netlify's deploy list to publish the previous known-good deploy if a new
release fails. Git-based deploys keep the frontend and matching API version
together, so roll back the whole deploy rather than only the static assets.
