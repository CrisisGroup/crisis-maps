# Agent handoff: Uganda gold graphic

## Task and scope

Continue refining the interactive chart in `uganda-gold/` according to the user's
next instructions. The deliverable is a standalone static page embedded in an
iframe in a Drupal article. This is a Crisis Group project.

The archive contains the full repository's source files, but the current design
task concerns `uganda-gold/`. Keep unrelated charts, the Yemen data pipeline and
the repository's deployment workflow out of routine chart refinements.

Read the repository's `AGENTS.md` and `uganda-gold/README.md` before editing.
Follow any additional instructions supplied by the user in the new conversation.

## Snapshot

Prepared on 8 December 2026 from the local `main` working tree of
<https://github.com/CrisisGroup/crisis-maps>.

- Base commit: `814041e105c1e9627d4f2ddaceaec3ff077c3176`,
  `Prepare Uganda gold chart for Drupal iframe embedding`.
- The latest changes removing outer spacing are included in the files in this
  archive. Those changes were not committed or pushed when this handoff was made.
- This handoff is also a new, uncommitted file.
- Git history, installed dependencies and ignored local files are not included.
  Treat this as a source snapshot, not a Git checkout.

Use these working files as the starting point. Replacing them with the base
commit would undo the user's latest spacing request.

## Files

- `uganda-gold/gold.html`: entry page, heading, controls container, SVG container,
  source notes, metadata and font links. Retain this URL for existing embeds.
- `uganda-gold/style.css`: all authored page styles, transitions and responsive
  layout. Keep markup and CSS separate.
- `uganda-gold/chart.js`: supplied data, totals, SVG construction, source switching,
  tooltips and label positioning. It is a deferred script scoped to this page.
- `uganda-gold/README.md`: preview, publishing and Drupal iframe instructions.

The original graphic was created in Claude as one HTML file. It has since been
split into readable HTML, CSS and JavaScript. Unused styles and Claude-specific
metadata have been removed. Do not reintroduce the single-file structure as part
of routine edits. SVG coordinates, presentation attributes and dynamic styles
that depend on data remain in JavaScript intentionally.

## Requirements already established by the user

1. The graphic must have no margin or padding on its outer boundaries, including
   on mobile. The page fills the iframe width. The heading, controls and source
   notes have no horizontal gutters; the wrapper has no padding or width cap.
   Preserve the spacing between sections.
2. The SVG's own 36-unit side gutters have also been removed. Its current
   `viewBox` is `36 -38 1008 975`. Existing drawing coordinates remain in place.
   Resetting the viewBox to `0 -38 1080 975` would restore unwanted side space.
3. Preserve the user's shortened methodology paragraph in `gold.html`. Do not
   restore the longer explanation from the original Claude version.
4. Never use the U+00B7 middle-dot character in authored copy, UI or documentation
   for this Crisis Group project. Use commas, colons, parentheses or line breaks.
5. Keep the site static and suitable for GitHub Pages. Local assets must use
   relative URLs, working both at a domain root and under a repository subpath.
   No runtime server, secret browser credentials or server-dependent routing.

## Chart behavior and data

- The three source views are Uganda's declarations (`uganda`), trading partners'
  declarations (`partners`) and adjusted figures (`adjusted`). Controls show
  totals for 2020 to 2024. There is no year selector in the current interface.
- `RAW` stores the supplied figures in the order of `ALL`, which combines the
  inflow countries and outflow destinations. Keep those arrays aligned.
- `null` means not reported; `0` means a reported zero. Preserve that distinction
  in totals, labels, square outlines and tooltip comparisons.
- The Uganda and partner totals are calculated from their annual records; the
  adjusted series supplies an all-years total directly.
- Hovering a country or flow compares its values across the three sources.
- The current design uses a Uganda silhouette, textured amber inflow tubes,
  dark export tubes, a red dotted DR Congo flow, proportional squares and summary
  bars for inflow, outflow and the unexplained gap. Refine this design in response
  to the user rather than replacing it wholesale.
- Treat the figures and source claims as supplied editorial material. They have
  not been independently verified during this cleanup. Do not silently change
  values, country mappings, source labels or methodology to resolve visual issues.

## Layout and iframe considerations

The header, controls and source notes adapt to the iframe width. Below 800px,
the SVG retains an 800px minimum width inside its own horizontal scroll region;
the surrounding page must not gain horizontal overflow. Country labels should
remain readable rather than shrinking the entire chart to phone width.

Preserve the source controls' accessible label, pressed states, keyboard operation
and visible focus styles. The chart's scroll region can be focused and scrolled
with the keyboard. Honor reduced-motion preferences and retain the no-JavaScript
message.

Fonts load from Adobe Fonts and Google Fonts, with fallbacks. Label positions are
recalculated after font loading. In `drawSummary`, the final glyph's bounding box
is checked so the gap label stays inside the right edge after removing the SVG
gutters. Preserve equivalent protection if changing that code. Tooltips must
also remain inside the iframe viewport.

The Drupal example in the README uses a full-width iframe and reserves 1400px
of height. Its height must be checked against the actual article width; a wider
SVG becomes taller. The chart does not automatically resize its parent iframe.
Automatic height would require coordinated integration with the Drupal page.
The Drupal article and its configuration are not part of this archive.

## Preview and verification

From the extracted repository directory:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/uganda-gold/gold.html>. There is no build step or
JavaScript package installation needed to run this chart.

To check repository-subpath hosting, serve the parent of the extracted
`crisis-maps` folder and open
<http://127.0.0.1:8000/crisis-maps/uganda-gold/gold.html>.

For changes affecting layout or rendering, check the relevant behavior:

- Switch all three sources. Check country values, square and tube updates,
  summary bars and the selected button.
- Inspect desktop and narrow iframe widths, including approximately 390px,
  800px, 1080px and 1440px. Check outer spacing and label clipping, especially
  the gap label at the right edge. Scroll the chart to inspect export labels on
  mobile. The outer page should not scroll horizontally.
- Check keyboard controls, tooltip positioning, reduced motion, web fonts and
  font fallbacks when those parts change.
- Confirm local CSS and JavaScript load at both preview paths without console
  errors. `node --check uganda-gold/chart.js` checks JavaScript syntax.

The cleanup was previously checked in Chrome with all three source views,
keyboard controls, tooltips, font loading and a locally hosted cross-origin
iframe. The latest spacing changes were checked at 390px, 1080px and 1440px.
The actual Drupal CMS has not been tested. These are prior verification results,
not a claim that subsequent edits have been checked.

## Returning work

Keep the three application files together when returning or deploying changes.
Update the README if the embed setup changes. Summarize what changed, what was
verified and any remaining limitations. In a real checkout, review the diff and
working-tree status before committing, and follow the user's current publishing
instructions.
