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
