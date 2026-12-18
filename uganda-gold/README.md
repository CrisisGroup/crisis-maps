# Uganda gold flows

Static chart for an iframe in Drupal. There is no build step or runtime server.

- `uganda700_v2.html`: page structure, heading, source notes and font links.
- `uganda700.css`: layout, typography, responsive rules and chart transitions.
- `uganda700.js`: supplied figures, SVG rendering, source controls and tooltips.

V2 is the retained chart version. Its filename and the names of its CSS and
JavaScript assets are unchanged. Local assets use relative URLs, so the chart
works at a domain root or under `/crisis-maps/uganda-gold/`. The parent
repository's GitHub Pages workflow already publishes this directory. Deploy all
three files together; web fonts load from Adobe Fonts and Google Fonts, with
system-font fallbacks.

The compact layout retains the three-line DR Congo annotation, whole-number
gap percentages, bottom-right summary bars and updated source notes with the
supplied "about $150M" cutoff wording.

## Local preview

From the repository root:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/uganda-gold/uganda700_v2.html>.

## Drupal embed

After publishing, use the site's iframe component or a text format that permits
iframe markup. For the repository's GitHub Pages address:

```html
<iframe
  src="https://crisisgroup.github.io/crisis-maps/uganda-gold/uganda700_v2.html"
  title="Uganda gold imports and exports, 2020 to 2024"
  width="700"
  height="1100"
  loading="lazy"
  style="display: block; width: 100%; border: 0;"
></iframe>
```

The page fills its iframe without outer margins or padding. Below 700px, it
uses a portrait diagram: imports on the left flow into Uganda, and all three
export destinations appear underneath. The summary and source notes follow.
The entire chart fits the available width, with no horizontal scrolling or
internal scroll area. Country names are 13px and values are 12px. At 700px and
above, the original desktop diagram and typography are retained.

The example reserves 1100px of height. For the existing CMS iframe with
`scrolling="no"` and `height="810"`, change only the height to `1100`. Keeping
810px cuts off the source notes and part of the diagram. The page does not
resize its parent iframe automatically. JavaScript must be allowed inside the
iframe for the interactive chart to render.

The phone layout uses the container's actual width and a `ResizeObserver`,
following the viewport sizing approach used by `rok-bases`. It shares the
desktop chart's data and formatting functions. Tapping a country compares the
three sources; Enter or Space also opens that comparison, and Escape closes it.
Only this page uses `uganda700.css` and `uganda700.js` in the current repository.

Measured content heights in Chromium mobile emulation, with all notes visible:

| Iframe width | Web fonts | Font fallbacks |
| ------------ | --------- | -------------- |
| 280px        | 1079px    | 1079px         |
| 320px        | 1060px    | 1079px         |
| 350px        | 1030px    | 1049px         |
| 375px        | 1030px    | 1030px         |
| 390px        | 1030px    | 1030px         |
| 700px        | 811px     | 811px          |

These are content heights rounded up to whole pixels. Larger user font settings
or different browser font metrics can require more space. A 390px article with
20px gutters has a 350px iframe. In the minimal reproduction, the iframe,
`.wrap`, `.controls`, `.grp` and `.chart-viewport` all measured 350px wide. Neither
the half-width symptom nor a blank diagram reproduced. The height cutoff did:
the original document needed 1070px at that width, and the diagram began at 289px.

To investigate a remaining live-article width mismatch, compare the article
content width and the iframe's bounding width in the parent page. Then select
the iframe's document in browser developer tools and measure `innerWidth`,
`visualViewport.width`, `.wrap`, `.controls`, `.grp` and `.chart-viewport`.
Check their computed widths, transforms and the loaded CSS URL. An iframe
narrower than the article points to its CMS wrapper; a full-width iframe with
a different child viewport width points to viewport sizing or scaling inside
the frame. The chart no longer has an oversized SVG or a 700px minimum width.
The live Uganda article returned a Cloudflare block to the automated browser,
so its actual CMS wrapper dimensions have not been confirmed. Minimal report
and visual-explainer wrappers tested with the local compiled CMS theme both
measured 350px. The live article's surrounding containers and iframe settings
still need measurement; the local fixture does not establish their dimensions.
