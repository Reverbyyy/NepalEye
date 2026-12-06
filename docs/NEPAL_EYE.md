# NEPAL EYE

**See Nepal. Understand Nepal. In Real Time.**

NEPAL EYE is a Nepal-focused presentation of God's Eye View, retaining its
Cesium globe, imagery and terrain sources, searchable place catalog, layer
system, provider server, and existing data displays. The standalone camera
opens over central Nepal (28.25° N, 84.1° E, 1,300 km altitude). The Nepal
boundary is resolved through the existing place-outline service. The included
Bhote Koshi flood replay remains available as a sourced historical scene.

## Architecture and current capabilities

- **Frontend:** Vite with Vue components and vanilla JavaScript application
  services.
- **Globe:** Cesium, with the upstream imagery, terrain, and optional 3D tile
  providers. Provider terms and API keys remain applicable.
- **Data:** Existing modular source and layer system, backed by Node server
  providers. Earthquakes, weather, satellite imagery, and other global layers
  retain their upstream refresh and source timestamp behavior.
- **Search and geography:** Existing keyless place search, Nepal outline
  resolution, and OSM-backed map data.

The earthquake layer now supplements the global USGS feed with BIPAD's recent
earthquake endpoint. The server proxy requests a rolling 90-day window, caches
for 60 seconds, serves a bounded stale cache on temporary failure, and rejects
write methods. The client labels BIPAD records and links to their source API
record. Similar USGS/BIPAD reports are deduplicated. A live request returned an
empty 90-day result at implementation time, so no current BIPAD earthquake is
shown; USGS continues to provide the global earthquake layer.

The change does **not** add DHM weather, flood or river layers, BIPAD non-quake
incident types, road advisories, a PostGIS store, or AI incident processing.
This repository includes a Netlify API adapter that removes the server-key
editor and limits public routes to `/api/*`; see the [Netlify deployment
guide](NETLIFY_DEPLOY.md). Netlify Server is currently Early Access and this
deployment uses in-memory rate limits, so use it for low-volume hosting only.
For a production service with strict uptime or spend guarantees, put the API on
a stable Node host and use a shared rate limiter.

This build excludes the upstream simulated traffic mode and synthetic moving
vehicle dots. It also refuses generated CCTV placeholder frames and unrelated
Street View images as camera-feed substitutes; failed camera sources return
unavailable. Real provider/model products remain identified by their source
and event/observation time. Forecasts, estimated camera headings, and modeled
air quality are estimates and should not be read as direct observations.

Unavailable source integrations are labeled **Coming Soon** in the layer
panel. The welcome screen also names the Nepal feeds not connected yet:
official flood, DHM weather, road advisories, and local news. Server startup no
longer warms the global camera count/catalog in the background; the CCTV
catalog is only requested if that layer is opened. The worldwide city index
is deferred until regional scale, avoiding about 720 KB of startup transfer
for the Nepal overview.

## Nepal public data sources

- **BIPAD earthquakes:** Connected at `/api/v1/earthquake/` through the
  same-origin `/api/bipad/earthquakes` proxy. Its browsable OpenAPI documents
  the `event__on__gt` date filter. The integration only requests the most
  recent 90 days and caps the response at 1,000 records. Consult the live
  [BIPAD API docs](https://bipadportal.gov.np/api/) for response fields,
  pagination, and current availability. The same docs expose GET resources
  such as `/api/v1/event/`, `/api/v1/fire/`, `/api/v1/rain/`, `/api/v1/river/`,
  and `/api/v1/weather/`, which are not connected yet. BIPAD's technical manual describes
  feeds it ingests from DHM, the National Seismological Centre, and ICIMOD;
  freshness should therefore be taken from each returned observation, not
  inferred from polling frequency.
- **DHM:** [DHM data services](https://dhm.gov.np/pages/data) and its
  [data request page](https://dhm.gov.np/request-data) publish data access
  information. No anonymous, documented operational API contract has been
  verified for this implementation; obtain permission/credentials and confirm
  terms before connecting it directly.
- **Administrative boundaries:** [LocalBoundaries by Open Knowledge Nepal](https://localboundries.oknp.org/about/)
  provides province, district, and local-level boundary data in GIS formats.
  Confirm dataset-specific licensing and attribution before bundling it.
- **Road advisories and news:** No Nepal provider is configured here. Avoid
  labeling OSM road geometry or general traffic simulation as a live closure
  or official advisory.

## Development

The upstream project requires Node.js 24.14+ or 26.x and npm. From the repo
root:

```powershell
npm ci
npm run doctor
npm run dev
```

Open `http://localhost:4173`. For the existing upstream container deployment,
see `docker-compose.yml`, `.env.example`, and the upstream README. Do not
publish a local instance as a public read-only site until its settings and
management routes have been reviewed and access controlled. No secrets should
be placed in browser-exposed `VITE_*` variables.

For Netlify, use the Git or CLI workflow in
[NETLIFY_DEPLOY.md](NETLIFY_DEPLOY.md). A manual upload of `dist/` alone omits
the API server and does not provide the app's connected data routes.

## Implementation plan

1. Preserve Cesium and the existing modular layer/provider system.
2. Make Nepal the initial camera target and apply the NEPAL EYE identity.
3. Extend the BIPAD proxy with additional disaster types only after reviewing
   each resource's schema and freshness fields.
4. Add an explicit read-only API boundary and provider sync/cache policy before
   any public hosting. Record source and retrieval times separately.
5. Add licensed administrative boundaries and verified DHM/road/news feeds;
   label missing or stale sources clearly.
