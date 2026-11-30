# Yemen territorial control demo

Static Mapbox GL JS demo within the existing `CrisisGroup/crisis-maps` repository, using the surrounding projects' plain HTML/CSS/JavaScript conventions. It is published by the parent repository's Pages workflow at `/crisis-maps/yemen-control/`.

The map fills the window with a basic legend in the bottom left. Source timestamps, refresh status, attribution and classification diagnostics are available under the legend's collapsed **Source & data** disclosure. Click an area for its original name and derived control group; selection is shown by a highlight. Polygons have 1px outlines at full opacity, matching each feature's control colour.

Mapbox's native `maxBounds` limits panning and zooming out to the regional navigation envelope configured in `config.js`, including Yemen, Socotra and nearby waters. This constrains the camera only; source geometries are not clipped.

The darker, muted palette uses teal for Ansarallah, brick red for YNA, purple for STC, pale rose (`#dbaeb0`) for Southern forces, blue for NSF / Giants Brigades, brown for the KSA fortified post and grey for unclassified areas. Colours and fill opacity (1, fully opaque) are configured in `lib/control-config.js`; the legend and map use this same configuration.

A solid black Yemen background uses the [Mapbox Countries v1](https://docs.mapbox.com/data/tilesets/reference/mapbox-countries-v1/) vector tileset, `mapbox.country-boundaries-v1`, filtered to `iso_3166_1 = YE` in the `country_boundaries` layer. It follows Mapbox's `disputed = false` and `worldview = all/US` filtering guidance. This country fill sits beneath the territorial-control polygons and the basemap labels; it is not a control category. Its settings are in `config.js` under `countryFill`.

## Run locally

Requires Node.js 22 or later.

```sh
cd yemen-control
npm ci
npm run build
npm run dev
```

Open http://127.0.0.1:4173/. The build never contacts Google. It first prepares the supplied snapshot, then includes the last published dataset if one exists. Run `npm run refresh` and rebuild to check Google manually. `npm run refresh -- --force --require-success` bypasses the cache and exits unsuccessfully if the source check fails. A normal refresh deliberately succeeds with a valid fallback so the failure status can still be published.

## Mapbox token

`config.js` reuses the **public `pk.` browser token** from the existing `../kovrig-pac/config.js` configuration and preserves the configured Mapbox style. Replace the token with a public token restricted to the intended deployment URLs for client handoff. Include both the local development origin and deployed origin as appropriate. Never use a secret `sk.` token.

Alternatively, set `MAPBOX_PUBLIC_TOKEN` at build time. The GitHub workflow reads the repository **variable** `MAPBOX_PUBLIC_TOKEN` (Settings → Secrets and variables → Actions → Variables); when absent it uses `config.js`. This value is intentionally public and appears in the browser assets. All actual source-fetch work happens in Node.js on the build runner.

## Same-origin data endpoint and cache

GitHub Pages has no runtime server, so the endpoint consists of static files published together:

- `./data/bundled.geojson`: classified copy of the attached `source/yemen_areas_polygons.geojson`; first map render.
- `./data/metadata.json`: mutable publication manifest, separate from features.
- `./data/datasets/<sha256>.geojson`: immutable successful dataset referenced by the manifest's relative `geojson_url`.

Consumers fetch metadata first and resolve `geojson_url` relative to its URL. The browser verifies the SHA-256 digest where Web Crypto is available. Versioned filenames and writing the pointer last prevent mismatched data/metadata during publication. Old datasets remain available for in-flight readers. No visitor fetches Google's KML.

`lib/refresh.js` caches successful source results for **900 seconds** using the persisted last-success timestamp. A refresh inside this window reuses the stored data without contacting Google. Network errors, HTTP failures, missing or duplicate folders, empty results, malformed XML, invalid coordinates, and unclosed rings retain the last successful dataset. If no successful fetch exists, they retain the bundled snapshot. Failed attempts advance `last_source_check_at`, but never the successful-fetch or served-snapshot timestamps. Corrupt persisted state fails explicitly rather than silently overwriting it.

Metadata includes `last_successful_source_fetch_at`, `last_source_check_at` (including failed checks), `served_snapshot_at`, `feature_count`, `geometry_counts`, `fallback_status`, `refresh_error`, `classification_warnings`, and `dataset_sha256`. `source_control_date` is null: **retrieval time is not a date when territorial control changed**. The UI labels check time in UTC, distinguishes fallback states, and polls published files every 15 minutes and on tab return. Updating the Mapbox source preserves the current camera.

## GitHub Pages deployment and refresh

The parent workflow at [`../.github/workflows/pages.yml`](../.github/workflows/pages.yml) deploys all maps on `main` pushes, manual dispatch, and at minutes 7/22/37/52 each hour. Its Yemen steps run from this directory, test and refresh the data, persist `yemen-control/data/`, and build the demo. The Pages artifact contains the other tracked maps plus this demo's built output at `yemen-control/`; development dependencies and test files are not published as part of the demo.

The workflow needs `contents: write`, `pages: write` and `id-token: write`; branch protection must allow the workflow bot to persist refresh results on `main`. It builds from the current `main` branch so reruns include previously saved refresh results, then publishes in a separate job after the Pages artifact has been uploaded. The optional repository variable `MAPBOX_PUBLIC_TOKEN` overrides the public token for the built demo. Existing maps retain their own configuration.

Confirm successful runs in the parent repository's Actions tab and check the actual source-check timestamp in the deployed UI. Schedules operate on the default `main` branch. GitHub may delay scheduled jobs or disable them after repository inactivity. This is a best-effort publication schedule, not a real-time feed. Local builds remain snapshots; they do not schedule background work.

The `REFRESH_JOB_CONFIGURED` build flag changes the UI's publication note only in the parent workflow. It does not substitute for confirming a successful workflow run. If Google fails, the valid fallback and failed-check metadata are still deployed. If persistence or deployment fails, Pages retains its previous deployment and its previous truthful check time.

## Data and editorial rules

- Source: [Yemen War, Google My Maps](https://www.google.com/maps/d/viewer?mid=1NZygQ5FhCvHG3ZH6Ddk3lbzAwnJum8M), whose description credits **@war_cube**. The fixed public KML URL is in `lib/data.js`.
- Only the exact **Yemen Areas** folder is accepted. Point/line-only placemarks and all other folders are excluded. Mixed collections retain only polygon components in their original feature; multipart polygons and holes survive.
- Coordinates, altitude where supplied, original names, IDs, descriptions and extended attributes are preserved. No simplification, merge, dissolve, clipping, ring closure repair, rounding or spatial inference is performed. The Mapbox source also uses `tolerance: 0`; ordinary map rendering still involves screen/tile projection.
- `source/yemen_areas_polygons.geojson` is the unchanged attached file. Its **52 features: 48 Polygons and 4 MultiPolygons** are baseline tests for that file only. Future valid source counts can change.
- **`lib/control-config.js` is the single documented configuration for rules, colours and legend order.** It applies the NSF / Giants Brigades rule before YNA, supports `Ansrallah-` and `YNA*-`, and keeps Southern forces and STC separate. Changing it requires a forced refresh/rebuild to republish derived attributes.
- Original `properties.name` is never edited. The only added classification fields are `control_group`, `control_color`, `classification_status`. Unknown names are grey, marked `needs_review`, and listed in diagnostics. **AA Zuqar Island** and **Hanish Islands** are initially unclassified.
- These categories reproduce source wording; they do not infer alliances or expand acronyms. The source-reported control has not been independently verified and does not represent Crisis Group's assessment.

## Validation

```sh
npm test
npm run build
npm run test:browser
```

Data tests cover baseline preservation, exact layer selection, mixed collections, multipart geometry, holes, precision, names/attributes, spelling and classification precedence, unknowns, malformed refreshes, durable caching, fallback and recovery. Browser tests use real Mapbox GL JS at both `/` and `/crisis-maps/yemen-control/`, covering legend, safe text handling, click popups, selected outlines, modifier-wheel gestures, reset, refresh without camera movement, failed publication reads, and a 390px mobile layout.

On Windows, browser tests use installed Chrome if available. Elsewhere, run `npx playwright install chromium` once. Mapbox/network access and a permitted public token are required for real-map tests. Screenshots and test results are ignored Git artifacts.

To inspect a repository-path preview manually:

```powershell
$env:PREVIEW_BASE = '/crisis-maps/yemen-control/'
$env:PORT = '4174'
npm run dev
```

Open http://127.0.0.1:4174/crisis-maps/yemen-control/. All application assets, modules and data URLs are relative; no rewrite rules or server-side routes are needed.
