# Uganda gold flows

Static chart for an iframe in Drupal. There is no build step or runtime server.

- `gold.html`: page structure, heading, source notes and font links.
- `style.css`: layout, typography, responsive rules and chart transitions.
- `chart.js`: supplied figures, SVG rendering, source controls and tooltips.

The existing `gold.html` URL is retained. Local assets use relative URLs, so the
chart works at a domain root or under `/crisis-maps/uganda-gold/`. The parent
repository's GitHub Pages workflow already publishes this directory. Deploy all
three files together; web fonts load from Adobe Fonts and Google Fonts, with
system-font fallbacks.

## Compact 700px version

`uganda700.html` is the compact layout, with its own `uganda700.css` and
`uganda700.js`. Deploy those three files together. It retains the revised
three-line DR Congo annotation, whole-number gap percentages and bottom-right
summary bars from the supplied version.

The page fills its iframe without outer margins or padding. Below 700px, the
chart scrolls horizontally while the heading, controls and source notes fit the
iframe width. Preview it at
<http://127.0.0.1:8000/uganda-gold/uganda700.html> after starting the server below.

For a Drupal embed, use the iframe example below with
`src="https://crisisgroup.github.io/crisis-maps/uganda-gold/uganda700.html"`,
`width="700"` and an initial `height="1200"`. Check the height at the article's
actual content width. This version also works under a repository subpath and
does not resize its parent iframe automatically.

`uganda700_v2.html` shares `uganda700.css` and `uganda700.js`, with the updated
source notes and the supplied "about $150M" cutoff wording. Deploy it alongside
those two assets. To embed v2, use the same dimensions and change the iframe URL
to `https://crisisgroup.github.io/crisis-maps/uganda-gold/uganda700_v2.html`.

## Local preview

From the repository root:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/uganda-gold/gold.html>.

## Drupal embed

After publishing, use the site's iframe component or a text format that permits
iframe markup. For the repository's GitHub Pages address:

```html
<iframe
  src="https://crisisgroup.github.io/crisis-maps/uganda-gold/gold.html"
  title="Uganda gold imports and exports, 2020 to 2024"
  width="1080"
  height="1400"
  loading="lazy"
  style="display: block; width: 100%; border: 0;"
></iframe>
```

The header, controls and notes fit the iframe's width. Below 800px, the chart
itself scrolls horizontally to keep country labels readable. The scroll region
can also be focused and scrolled with the keyboard.

The example reserves 1400px of height. Adjust that in Drupal after checking the
article's actual content width. This page does not resize its parent iframe;
automatic height would require integration with the parent page. JavaScript must
be allowed inside the iframe for the interactive chart to render.
