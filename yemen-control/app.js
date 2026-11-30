import { MAP_CONFIG } from './config.js';
import { CONTROL_CATEGORIES, CONTROL_PRESENTATION } from './lib/control-config.js';
import { classifyCollection, boundsOf, summarize } from './lib/data.js';

const $ = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isApple = /Mac|iPhone|iPad/.test(navigator.platform);
$('zoom-hint').textContent = `${isApple ? '⌘' : 'Ctrl'} + scroll to zoom`;
let map, data, metadata, popup, selectedIndex = null, currentHash = null, busy = false, loaded = false;
const json = async url => {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Data request failed (HTTP ${response.status}).`);
  return response.json();
};
function status(text, state = '') { $('map-status').textContent = text; $('map-status').dataset.state = state; }
function showMapError(message) { $('map-error').hidden = false; $('map-error-message').textContent = message; status('Map unavailable', 'error'); }
function fitDataset() {
  if (map && data && loaded) map.fitBounds(boundsOf(data), { padding: innerWidth < 701 ? { top: 65, right: 30, bottom: Math.min(310, innerHeight * 0.4), left: 30 } : { top: 70, right: 70, bottom: 70, left: 280 }, duration: reducedMotion ? 0 : 700, bearing: 0, pitch: 0 });
}
function mapData(collection) { return { ...collection, features: collection.features.map((feature, id) => ({ ...feature, id })) }; }
function clearSelection() {
  if (selectedIndex !== null && loaded) map.setFeatureState({ source: 'yemen-areas', id: selectedIndex }, { selected: false });
  selectedIndex = null;
  const previousPopup = popup; popup = null; previousPopup?.remove();
}
function selectFeature(index, lngLat) {
  const feature = data?.features[index];
  if (!feature) return;
  clearSelection(); selectedIndex = index;
  if (loaded) map.setFeatureState({ source: 'yemen-areas', id: index }, { selected: true });
  const name = feature.properties.name ?? '(Missing source name)';
  if (loaded) {
    const bounds = boundsOf({ features: [feature] });
    const position = lngLat || [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
    const content = document.createElement('div');
    const title = document.createElement('h3'); title.textContent = name;
    const group = document.createElement('p'); group.textContent = feature.properties.control_group;
    content.append(title, group);
    if (feature.properties.classification_status === 'needs_review') {
      const review = document.createElement('p'); review.className = 'small'; review.textContent = 'Unclassified · needs editorial review'; content.append(review);
    }
    popup = new mapboxgl.Popup({ maxWidth: '290px', focusAfterOpen: false, closeOnMove: false }).setLngLat(position).setDOMContent(content).addTo(map);
    const currentPopup = popup;
    popup.on('close', () => { if (popup === currentPopup) clearSelection(); });
  }
}
function selectFromList(index) {
  $('diagnostics').open = false; document.querySelector('.map-info').open = false;
  if (loaded) {
    map.fitBounds(boundsOf({ features: [data.features[index]] }), { padding: 80, maxZoom: 10, duration: reducedMotion ? 0 : 650 });
  }
  selectFeature(index);
}
function renderDataUI() {
  const summary = summarize(data);
  $('area-count').textContent = `${summary.feature_count} areas`;
  $('legend').replaceChildren(...CONTROL_CATEGORIES.map(category => {
    const row = document.createElement('li');
    const swatch = document.createElement('span'); swatch.className = 'swatch'; swatch.style.setProperty('--swatch', category.color); swatch.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span'); label.textContent = category.group;
    row.append(swatch, label); return row;
  }));
  const warnings = summary.classification_warnings;
  $('review-count').textContent = `${warnings.length} ${warnings.length === 1 ? 'label needs' : 'labels need'} review`;
  $('review-list').replaceChildren(...warnings.map(warning => {
    const row = document.createElement('li'); const button = document.createElement('button'); button.type = 'button'; button.textContent = warning.name ?? '(Missing source name)'; button.addEventListener('click', () => selectFromList(warning.feature_index)); row.append(button); return row;
  }));
  $('diagnostics').hidden = !warnings.length;
}
function renderMetadata() {
  const checked = metadata?.last_source_check_at;
  $('source-checked').textContent = checked ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(checked)) + ' UTC' : 'Not yet checked';
  $('source-checked').title = checked || 'No successful or attempted source refresh has been recorded.';
  const lastSuccess = metadata?.last_successful_source_fetch_at;
  if (metadata?.fallback_status === 'last_successful') {
    $('data-state').textContent = `The latest source check failed. Showing the last successful dataset, retrieved ${new Date(lastSuccess).toLocaleString(undefined, { timeZone: 'UTC' })} UTC.`;
  } else if (!lastSuccess) {
    $('data-state').textContent = metadata?.refresh_error ? 'The source check failed. Showing the supplied baseline snapshot.' : 'Showing the supplied baseline snapshot. Its source observation date is unknown.';
  } else $('data-state').textContent = 'Showing the latest successfully retrieved source data.';
  $('data-state').title = metadata?.refresh_error || '';
  if (loaded) status(metadata?.fallback_status === 'last_successful' ? 'Saved data · source unavailable' : !lastSuccess ? 'Bundled snapshot' : 'Source snapshot', metadata?.refresh_error ? 'warning' : '');
}
async function refreshPublished(manual = false) {
  if (busy) return;
  busy = true; $('refresh').disabled = true;
  if (manual) $('refresh-result').textContent = 'Checking published files…';
  try {
    const metadataUrl = new URL(MAP_CONFIG.metadataUrl, location.href);
    const next = await json(metadataUrl);
    if (next.source_layer !== 'Yemen Areas' || !/^[a-f0-9]{64}$/.test(next.dataset_sha256) || next.geojson_url !== `datasets/${next.dataset_sha256}.geojson` || !Number.isInteger(next.feature_count) || next.feature_count < 1 || !['none', 'bundled_snapshot', 'last_successful'].includes(next.fallback_status)) throw new Error('Published data metadata is invalid.');
    for (const key of ['last_source_check_at', 'last_successful_source_fetch_at', 'served_snapshot_at']) {
      if (next[key] !== null && !Number.isFinite(Date.parse(next[key]))) throw new Error('Published data timestamp is invalid.');
    }
    if (next.dataset_sha256 !== currentHash) {
      const incoming = await json(new URL(next.geojson_url, metadataUrl));
      const classified = classifyCollection(incoming);
      if (classified.features.length !== next.feature_count) throw new Error('Published feature count does not match its metadata.');
      if (crypto.subtle) {
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(incoming)));
        const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
        if (hash !== next.dataset_sha256) throw new Error('Published dataset integrity check failed.');
      }
      if (loaded) clearSelection();
      data = classified; currentHash = next.dataset_sha256;
      if (loaded) map.getSource('yemen-areas').setData(mapData(data)); // Preserve camera on refresh.
      renderDataUI();
    }
    metadata = next; renderMetadata();
    if (manual) $('refresh-result').textContent = 'Published data checked. Map view preserved.';
  } catch (error) {
    $('refresh-result').textContent = 'Published data unavailable. Keeping the displayed snapshot.';
    $('refresh-result').title = error.message;
    if (loaded) status('Saved data · update unavailable', 'warning');
  } finally { busy = false; $('refresh').disabled = false; }
}
function initMap() {
  if (!window.mapboxgl) { showMapError('Mapbox GL JS could not be downloaded. Check your connection, then try again. The legend and source details remain available.'); return false; }
  if (!MAP_CONFIG.accessToken?.startsWith('pk.')) { showMapError('Configure a public Mapbox token in config.js. Secret tokens cannot be used in this demo.'); return false; }
  mapboxgl.accessToken = MAP_CONFIG.accessToken;
  try {
    map = new mapboxgl.Map({ container: 'map', style: MAP_CONFIG.style, center: [47.5, 15.5], zoom: 5, maxBounds: MAP_CONFIG.maxBounds, projection: 'mercator', cooperativeGestures: true, attributionControl: true });
    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: false }), 'top-right');
    map.addControl(new mapboxgl.ScaleControl({ maxWidth: 100, unit: 'metric' }), 'bottom-right');
    map.on('error', event => {
      const message = event.error?.message || 'Map service request failed.';
      if (!loaded) { showMapError('The basemap could not load. Check your connection and that the public Mapbox token permits this URL.'); refreshPublished(); }
      else { status('Basemap request failed', 'warning'); $('map-status').title = message; }
    });
    map.on('load', () => {
      $('map-error').hidden = true;
      const before = map.getStyle().layers.find(layer => layer.type === 'symbol' && layer.layout?.['text-field'])?.id;
      map.addSource('country-boundaries', { type: 'vector', url: MAP_CONFIG.countryFill.tileset });
      map.addLayer({
        id: 'yemen-country-fill', type: 'fill', source: 'country-boundaries',
        'source-layer': MAP_CONFIG.countryFill.sourceLayer,
        filter: ['all',
          ['==', ['get', 'iso_3166_1'], MAP_CONFIG.countryFill.isoCode],
          ['==', ['get', 'disputed'], 'false'],
          ['any', ['==', ['get', 'worldview'], 'all'], ['in', MAP_CONFIG.countryFill.worldview, ['get', 'worldview']]],
        ],
        paint: { 'fill-color': MAP_CONFIG.countryFill.color, 'fill-opacity': 1, 'fill-outline-color': 'rgba(0, 0, 0, 0)' },
      }, before);
      map.addSource('yemen-areas', { type: 'geojson', data: mapData(data), tolerance: 0 });
      map.addLayer({ id: 'control-fill', type: 'fill', source: 'yemen-areas', paint: { 'fill-color': ['get', 'control_color'], 'fill-opacity': CONTROL_PRESENTATION.fillOpacity, 'fill-outline-color': 'rgba(0, 0, 0, 0)' } }, before);
      map.addLayer({ id: 'control-outline', type: 'line', source: 'yemen-areas', paint: { 'line-color': ['get', 'control_color'], 'line-width': 1, 'line-opacity': 1 } }, before);
      map.addLayer({ id: 'control-selected', type: 'line', source: 'yemen-areas', paint: { 'line-color': '#152d38', 'line-width': 2.7, 'line-opacity': ['case', ['boolean', ['feature-state', 'selected'], false], 1, 0] } }, before);
      loaded = true; $('reset').disabled = false; fitDataset(); renderMetadata();
      // Render the supplied snapshot first, then read the latest publication.
      map.once('idle', () => refreshPublished());
      map.on('click', 'control-fill', event => selectFeature(Number(event.features[0].id), event.lngLat));
      map.on('mouseenter', 'control-fill', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'control-fill', () => { map.getCanvas().style.cursor = ''; });
      map.on('click', event => { if (!map.queryRenderedFeatures(event.point, { layers: ['control-fill'] }).length) clearSelection(); });
    });
    return true;
  } catch (error) { showMapError(`This browser could not start the interactive map. ${error.message}`); return false; }
}
$('reset').addEventListener('click', () => { clearSelection(); fitDataset(); });
$('refresh').addEventListener('click', () => refreshPublished(true));
$('retry-map').addEventListener('click', () => location.reload());
document.addEventListener('keydown', event => { if (event.key === 'Escape') clearSelection(); });

try {
  data = classifyCollection(await json(new URL(MAP_CONFIG.snapshotUrl, location.href)));
  renderDataUI();
  if (!initMap()) await refreshPublished();
  setInterval(() => { if (!document.hidden) refreshPublished(); }, MAP_CONFIG.pollIntervalMs);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshPublished(); });
  json(new URL('./deployment.json', location.href)).then(deployment => {
    if (deployment.refresh_job_configured) $('publication-note').textContent = 'Published by GitHub Actions. Source checks are scheduled every 15 minutes; runs may be delayed. The time above records the latest actual check.';
  }).catch(() => {});
} catch (error) {
  showMapError('The bundled polygon data could not load. Check the deployment files and your connection, then try again.');
  $('area-count').textContent = 'Data unavailable'; $('data-state').textContent = error.message;
}
