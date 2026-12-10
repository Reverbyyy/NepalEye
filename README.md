<div align="center">

<img src="assets/logo.jpeg" alt="NEPAL EYE - See Nepal. Understand Nepal. In Real Time." width="100%" />

<br/><br/>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/logo-light.png">
  <img src="assets/logo-dark.png" alt="Nepal Eye logo" width="360" />
</picture>

<a href="#quick-start">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=20&duration=2800&pause=900&color=4DABFF&center=true&vCenter=true&width=700&lines=Live+globe+of+Nepal+in+your+browser;Flights+%C2%B7+Satellites+%C2%B7+Earthquakes+%C2%B7+Fires+%C2%B7+Weather;Powered+by+Cesium+%2B+BIPAD+%2B+USGS;Starts+with+zero+API+keys" alt="Typing animation: live globe of Nepal, layers, data sources, no keys needed" />
</a>

<br/>

![Node](https://img.shields.io/badge/node-%3E%3D24.14%20%3C25%20%7C%20%3E%3D26%20%3C27-5FA04E?logo=nodedotjs&logoColor=white&style=for-the-badge)
![CesiumJS](https://img.shields.io/badge/CesiumJS-live%20globe-6CADDF?logo=cesium&logoColor=white&style=for-the-badge)
![Vite](https://img.shields.io/badge/Vite-dev%20server-646CFF?logo=vite&logoColor=white&style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-DC143C?style=for-the-badge)
![Keys](https://img.shields.io/badge/API%20keys-optional-ffb703?style=for-the-badge)

<br/>

[**Quick start**](#quick-start) &nbsp;•&nbsp;
[**Features**](#what-it-does) &nbsp;•&nbsp;
[**Configuration**](#configuration) &nbsp;•&nbsp;
[**Architecture**](#architecture) &nbsp;•&nbsp;
[**Deploy**](#deployment) &nbsp;•&nbsp;
[**Data sources**](#data-and-attribution)

</div>

---

## Overview

**NEPAL EYE** is a Nepal-focused, browser-based live globe. It keeps the existing
Cesium scene, imagery, terrain, search, layer system, and provider server, and
opens over central Nepal instead of the default global view.

| | |
| --- | --- |
| 🎥 **Opening camera** | 28.25° N, 84.1° E, about 1,300 km altitude |
| 🗺️ **Nepal boundary** | From the existing place-outline service |
| 🌋 **Earthquakes** | Global USGS feed combined with BIPAD's recent earthquake endpoint via a same-origin proxy |
| 🌊 **Flood replay** | Bhote Koshi flood replay, kept as a sourced historical scene |
| 🎨 **Branding** | NEPAL EYE UI, Nepal-focused loading screen, icon, and manifest |

## What it does

<table>
<tr>
<td width="50%" valign="top">

### 🌍 Live globe
Flights, vessels, satellites, earthquakes, fires, weather, cameras, radio,
infrastructure, and more as toggleable layers.

### 🖱️ Context cards
Click a contact to inspect it, follow it, or open nearby items.

### 🔎 Search and camera
Keyless place search, coordinates, share links, and scene presets.

</td>
<td width="50%" valign="top">

### 🎙️ Voice and tools
Optional voice control and MCP tools answer questions from the same live data
the globe shows.

### 🛣️ Street level
Google Street View, Mapillary, KartaView, and Panoramax where configured.

### 🇳🇵 Nepal focus
BIPAD earthquakes, Nepal outline resolution, and a Nepal-first opening camera.

</td>
</tr>
</table>

## Quick start

> **Requires** Node.js `>=24.14.0 <25` or `>=26 <27`.

```powershell
npm ci
npm run doctor
npm run dev
```

Open the URL printed by Vite (normally <http://localhost:4173>). The app starts
**without API keys** using keyless imagery and terrain.

<details>
<summary><b>Check a production build</b></summary>

```powershell
npm run build
npm run preview
```

</details>

## Configuration

Provider keys are optional. Add them through the in-app **Provider Settings**
panel, or copy `.env.example` to `.env` and fill in only the services you use.

| Type | Keys | Notes |
| --- | --- | --- |
| 🌐 **Browser-exposed** | `GOOGLE_MAPS_API_KEY`, `CESIUM_ION_TOKEN`, `MAPILLARY_CLIENT_TOKEN` | Restrict by referrer and API in the provider console. |
| 🔒 **Server-only** | `OPENAI_API_KEY`, `GEMINI_API_KEY`, `GOOGLE_MAPS_SERVER_API_KEY`, `OPENSKY_CLIENT_SECRET`, `AISSTREAM_API_KEY`, and others in `.env.example` | Never sent to the browser. |

> [!WARNING]
> Never commit a real key. `.env` and `.env.*` are ignored; `.env.example` is
> the tracked template.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        M[src/main.js] --> S[src/standalone/]
        S --> A[src/app/]
        A --> L[src/layers/]
        A --> R[src/render/<br/>Cesium adapter]
        S --> T[src/tools/<br/>query catalog]
    end
    subgraph Server
        P[server/providers/<br/>/api proxies + rate limits]
        MCP[server/mcp/<br/>local MCP server]
    end
    L -- same-origin /api --> P
    T --> MCP
    P --> D[(USGS · BIPAD · OpenSky · AISStream · ...)]
```

<details>
<summary><b>Folder-by-folder reference</b></summary>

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

</details>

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

> [!CAUTION]
> Do not publish a local instance as a public read-only site until its
> settings, provider routes, and management endpoints have been reviewed and
> access controlled.

## Data and attribution

Third-party data and media keep their own licenses. See
[`DATA_SOURCES.md`](DATA_SOURCES.md) for the source-by-source terms and
[`public/models/README.md`](public/models/README.md) for model provenance.
The MIT license covers the source code only, not third-party data or visual
assets.

## License

MIT. See [`LICENSE`](LICENSE).

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0b1233,50:4dabff,100:ff4d6d&height=110&section=footer" width="100%" alt="" />

**Made for Nepal 🇳🇵**

</div>