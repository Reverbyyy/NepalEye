# NEPAL EYE

**See Nepal. Understand Nepal. In Real Time.**

NEPAL EYE is a Nepal-focused, browser-based live globe. It keeps the existing
Cesium scene, imagery, terrain, search, layer system, and provider server, and
opens over central Nepal instead of the default global view.

- Camera starts over Nepal (28.25° N, 84.1° E, about 1,300 km altitude).
- The Nepal boundary comes from the existing place-outline service.
- The earthquake layer combines the global USGS feed with BIPAD's recent
  earthquake endpoint through a same-origin proxy.
- The Bhote Koshi flood replay remains available as a sourced historical scene.
- The UI is branded NEPAL EYE, with a Nepal-focused loading screen, icon, and
  manifest.

## What it does

- **Live globe:** flights, vessels, satellites, earthquakes, fires, weather,
  cameras, radio, infrastructure, and more as toggleable layers.
- **Context cards:** click a contact to inspect it, follow it, or open nearby
  items.
- **Search and camera:** keyless place search, coordinates, share links, and
  scene presets.
- **Voice and tools:** optional voice control and MCP tools answer questions
  from the same live data the globe shows.
- **Street level:** Google Street View, Mapillary, KartaView, and Panoramax
  where configured.
- **Nepal focus:** BIPAD earthquakes, Nepal outline resolution, and a
  Nepal-first opening camera.

## Quick start

Requires Node.js `>=24.14.0 <25` or `>=26 <27`.

```powershell
npm ci
npm run doctor
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:4173`). The app starts
without API keys using keyless imagery and terrain.

To check a production build:

```powershell
npm run build
npm run preview
```

## Configuration

Provider keys are optional. Add them through the in-app **Provider Settings**
panel, or copy `.env.example` to `.env` and fill in only the services you use.

- Browser-exposed keys: `GOOGLE_MAPS_API_KEY`, `CESIUM_ION_TOKEN`,
  `MAPILLARY_CLIENT_TOKEN`. Restrict these by referrer and API in the provider
  console.
- Server-only keys: `OPENAI_API_KEY`, `GEMINI_API_KEY`,
  `GOOGLE_MAPS_SERVER_API_KEY`, `OPENSKY_CLIENT_SECRET`,
  `AISSTREAM_API_KEY`, and the other provider credentials listed in
  `.env.example`.

Never commit a real key. `.env` and `.env.*` are ignored; `.env.example` is the
tracked template.

## Architecture

| Path | Role |
| --- | --- |
| `src/main.js` | Browser entry; loads locale, then starts the standalone app. |
| `src/standalone/` | Composition root for the page: scene, controls, data, and tools. |
| `src/app/` | Application phases, renderer selection, catalog construction, data lifecycle. |
| `src/layers/` | One folder per feed or overlay. |
| `src/render/` | Renderer contract, Cesium adapter, stub, and conformance suite. |
| `src/tools/` | Query catalog shared by voice, the globe panel, and MCP. |
| `server/providers/` | Same-origin `/api` proxies and rate limits. |
| `server/mcp/` | Local MCP server and stdio entry. |
| `netlify/` | API-only Netlify function for production hosting. |

For a guided walkthrough, open
[`.tours/new-joiner-js-architecture.tour`](.tours/new-joiner-js-architecture.tour)
with the CodeTour extension. For the full Nepal-specific status, source notes,
and limitations, see [`docs/NEPAL_EYE.md`](docs/NEPAL_EYE.md).

## Testing

```powershell
npm test
npm run build
npm run test:track   # requires a running dev server
```

The unit suite runs standalone. The tracking regression uses headless Chromium
and a running app.

## Deployment

The frontend is static; `/api/*` runs in a Node process. Netlify can host both
through `netlify.toml` and `netlify/server/index.mjs`. See
[`docs/NETLIFY_DEPLOY.md`](docs/NETLIFY_DEPLOY.md) for the current Netlify
Server limits and the recommended production split.

Do not publish a local instance as a public read-only site until its settings,
provider routes, and management endpoints have been reviewed and access
controlled.

## Data and attribution

Third-party data and media keep their own licenses. See
[`DATA_SOURCES.md`](DATA_SOURCES.md) for the source-by-source terms and
[`public/models/README.md`](public/models/README.md) for model provenance.
The MIT license covers the source code only, not third-party data or visual
assets.

## License

MIT. See [`LICENSE`](LICENSE).
