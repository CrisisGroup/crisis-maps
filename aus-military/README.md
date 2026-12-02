# Australia’s Evolving Strategic Personality

UI titles and legend wording follow the supplied companion draft,
`Australia report CTSP28 Nov_LTH.docx`, particularly its military modernisation,
Force Posture Initiative and AUKUS sections. Display wording is adapted for the
map; the source inventories and their operating classifications are unchanged.

## Two-ocean focal points

The separate **Two-ocean geography** view shows Fleet Base West and Fleet Base East
at the exact coordinates supplied in `data/two_ocean_focal_points.csv`.
`data/ocean-focal-points.geojson` preserves the source metadata. `oceans.js`
draws two tapered curved arrows from those anchors into the Indian and Pacific
oceans. Control points and arrow endpoints are illustrative design choices,
not sourced routes or operational deployments. Both hubs are Australian fleet
facilities; this concept does not establish US basing or a future east-coast
submarine-base selection. The ocean arrows and the US-linked inventory have
separate views and never appear together.

## Australia site inventory

The map includes all 35 points supplied in `data/australia_us_aukus_sites.csv`,
reviewed in that inventory on 30 November 2026. These are supplied research
classifications, not independently reverified by this app. The original CSV is
preserved; `data/australia-sites.geojson` is its map-ready counterpart.

Each GeoJSON feature retains the CSV `id`, `map_category`,
`joint_operation_status`, `status`, `us_role`, `aukus_link`, `map_layer`,
`geographic_scope`, coordinate method, source URLs, notes and review date.
Coordinates are numeric `[longitude, latitude]`; they represent points rather
than surveyed facility boundaries. Update both the CSV and GeoJSON together.

`sites.js` maps the ten source categories into seven legend groups: officially
joint facilities, US-system facilities, US-contracted support, Australian
access/collaboration sites, Australian training areas, AUKUS industry, and
partner context. Exact category and joint-operation status remain visible in
each details drawer. A US-system facility does not imply US ownership of an entire
Australian base, and visiting forces, future plans and industry are not shown
as jointly commanded bases. The JGGRS operational caveat is retained.

All groups start enabled. Use the legend checkboxes to filter, or the site
selector to access individual locations that overlap at the current scale.
Defence cooperation is the default view and fits the mainland and Tasmania; choose Cocos airfield in
the selector to inspect that outlying context point. Site points, labels and
the inventory panel appear only in the Defence cooperation view. Two-ocean geography
hides them and closes the site drawer; category filters
are retained when returning to Australia.
Markers, outlines and labels fade in together over 650 ms when entering the
Australia view. Clicking a point eases the camera to its centre over 800 ms
without changing zoom; the site selector also eases to the selected site,
using its closer inspection zoom. Reduced-motion preferences skip animation.
The legend sits at bottom left. Site details slide in from the right on desktop
and from the bottom on mobile, with independently scrolling content. The camera
centres the selected site in the remaining map area. Close with the × button or
Escape; keyboard focus returns to the selector or map.

A static, one-page Mapbox GL JS app. No build step is required.

## GitHub Pages

Publish this directory as the root of its own GitHub repository. In that
repository, select **Settings → Pages → Build and deployment → Source →
GitHub Actions**, then push to `main` or run **Deploy to GitHub Pages** manually
from the Actions tab. The workflow publishes only the static app files.

The site works at `https://<owner>.github.io/<repository>/` as well as on a
custom domain: local assets use relative paths, and all external resources use
HTTPS. Python is only a local preview tool and is not required on GitHub Pages.
If the Mapbox public token has URL restrictions, allow the deployed site URL
in the token's settings or update `config.js` with a suitable public token.

For branch-based Pages deployment instead, select `main` and `/ (root)` as the
publishing source; `.nojekyll` keeps the static files from Jekyll processing.
If these files are hosted inside the parent `crisis-maps` Pages site, they also
work at `/crisis-maps/aus-military/`; the nested workflow only runs when this
directory is the root of its own repository.

See [GitHub's Pages workflow setup](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Local preview

Run `python serve.py` from this directory. It starts a localhost server and opens
the app in your browser. Press Ctrl+C in the terminal to stop the server.

Alternatively, run `python -m http.server 8000 --bind 127.0.0.1` and open
<http://localhost:8000>.

Do not double-click `index.html`: browsers can block Mapbox's worker scripts
when the page is opened through `file://`, leaving the map stuck loading or
reporting `Refused to cross-origin redirects of the top-level worker script.`
An internet connection is required for Mapbox's JavaScript, styles and tiles.

`config.js` contains the public Mapbox token, basemap and two camera presets.
The default Defence cooperation view uses globe projection, a 25° pitch and a −15° bearing,
with zoom fitted to Australia and the available screen space. The only view
options are Defence cooperation and Two-ocean geography; the selected button is highlighted.
Navigation is constrained by `maxBounds` from 65°E to 250°E (110°W), and
55°S to 65°N. The unwrapped eastern longitude keeps the bounds continuous
across the Pacific antimeridian. Mapbox may adjust zoom to respect these bounds.
Mapbox automatically transitions globe to Mercator at high zoom levels.

The public token is reused from the adjacent Crisis Maps apps. If its allowed
URLs do not include your host, replace it with an appropriate public token.

No maritime routes are asserted in this initial version. `app.js` provides an
empty `maritime-linkages` GeoJSON source and line layer for verified route data.
Use waterway waypoints and split any routes crossing the antimeridian before
adding them. Do not use straight origin/destination lines as shipping tracks.

Reference: [Mapbox globe documentation](https://docs.mapbox.com/mapbox-gl-js/guides/globe/).
