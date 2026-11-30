import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { CONTROL_PRESENTATION } from '../../lib/control-config.js';
import { MAP_CONFIG } from '../../config.js';
const baseline = JSON.parse(readFileSync(new URL('../../data/bundled.geojson', import.meta.url), 'utf8'));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'mapboxgl', {
      configurable: true,
      set(gl) {
        const Original = gl.Map;
        gl.Map = class extends Original { constructor(...args) { super(...args); window.__testMap = this; } };
        Object.defineProperty(window, 'mapboxgl', { value: gl, writable: true, configurable: true });
      },
    });
  });
});

async function ready(page) {
  const published = page.waitForResponse(response => response.url().endsWith('/data/metadata.json'));
  await page.goto('./');
  await expect(page.locator('#area-count')).toHaveText('52 areas');
  await expect(page.locator('#reset')).toBeEnabled({ timeout: 45000 });
  await page.waitForFunction(() => window.__testMap?.isSourceLoaded('yemen-areas') && !window.__testMap.isMoving());
  await published;
  await page.waitForFunction(() => !document.getElementById('refresh').disabled);
}

async function openInfo(page) {
  if (!await page.locator('.map-info').evaluate(details => details.open)) await page.locator('.map-info > summary').click();
}

test('real Mapbox render, shared legend, original baseline, labels and cooperative zoom', async ({ page }) => {
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  const initial = page.waitForResponse(response => response.url().endsWith('/data/bundled.geojson'));
  await ready(page);
  expect((await (await initial).json()).features).toEqual(baseline.features);
  await expect(page.locator('#legend li')).toHaveCount(7);
  await expect(page.locator('.sidebar')).toHaveCount(0);
  const viewport = page.viewportSize();
  const mapBox = await page.locator('#map-panel').boundingBox();
  expect(mapBox).toMatchObject({ x: 0, y: 0, width: viewport.width, height: viewport.height });
  const keyBox = await page.locator('.map-key').boundingBox();
  expect(keyBox.x).toBeLessThan(30);
  expect(viewport.height - keyBox.y - keyBox.height).toBeLessThan(50);
  await expect(page.locator('#map-error')).toBeHidden();
  await page.waitForFunction(() => window.__testMap.isSourceLoaded('country-boundaries'));
  const state = await page.evaluate(() => {
    const map = window.__testMap;
    const layers = map.getStyle().layers;
    return {
      opacity: map.getPaintProperty('control-fill', 'fill-opacity'),
      tolerance: map.getSource('yemen-areas').tolerance,
      labelsAbove: layers.some((layer, i) => i > layers.findIndex(l => l.id === 'control-fill') && layer.type === 'symbol' && layer.layout?.['text-field']),
      cooperative: map.getCooperativeGestures(),
      countryColor: map.getPaintProperty('yemen-country-fill', 'fill-color'),
      countryOpacity: map.getPaintProperty('yemen-country-fill', 'fill-opacity'),
      countryBelowControl: layers.findIndex(layer => layer.id === 'yemen-country-fill') < layers.findIndex(layer => layer.id === 'control-fill'),
      renderedCountries: [...new Set(map.queryRenderedFeatures({ layers: ['yemen-country-fill'] }).map(feature => feature.properties.iso_3166_1))],
    };
  });
  expect(state.opacity).toBe(CONTROL_PRESENTATION.fillOpacity); expect(state.labelsAbove).toBe(true); expect(state.cooperative).toBe(true);
  expect(state.countryColor).toBe('#000000'); expect(state.countryOpacity).toBe(1);
  expect(state.countryBelowControl).toBe(true); expect(state.renderedCountries).toEqual(['YE']);
  const zoom = await page.evaluate(() => window.__testMap.getZoom());
  await page.locator('canvas').hover(); await page.mouse.wheel(0, -300); await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__testMap.getZoom())).toBeCloseTo(zoom, 4);
  await page.keyboard.down('Control'); await page.mouse.wheel(0, -300); await page.waitForTimeout(700); await page.keyboard.up('Control');
  expect(await page.evaluate(() => window.__testMap.getZoom())).toBeGreaterThan(zoom);
  const constrained = await page.evaluate(() => {
    const map = window.__testMap;
    map.jumpTo({ center: [-100, 60], zoom: 0 });
    return { center: map.getCenter().toArray(), bounds: map.getBounds().toArray() };
  });
  expect(constrained.center[0]).toBeGreaterThanOrEqual(MAP_CONFIG.maxBounds[0][0]);
  expect(constrained.center[0]).toBeLessThanOrEqual(MAP_CONFIG.maxBounds[1][0]);
  expect(constrained.center[1]).toBeGreaterThanOrEqual(MAP_CONFIG.maxBounds[0][1]);
  expect(constrained.center[1]).toBeLessThanOrEqual(MAP_CONFIG.maxBounds[1][1]);
  expect(constrained.bounds[1][0] - constrained.bounds[0][0]).toBeLessThanOrEqual(MAP_CONFIG.maxBounds[1][0] - MAP_CONFIG.maxBounds[0][0] + 0.001);
  expect(errors).toEqual([]);
  await page.getByRole('button', { name: 'Reset view' }).click();
  await page.waitForFunction(() => !window.__testMap.isMoving());
  await page.screenshot({ path: '.cache/desktop.png', fullPage: true });
});

test('polygon click, safe popup, selected outline and reset view', async ({ page }) => {
  await ready(page);
  const originalCamera = await page.evaluate(() => ({ center: window.__testMap.getCenter().toArray(), zoom: window.__testMap.getZoom() }));
  const hit = await page.evaluate(() => {
    const map = window.__testMap; const canvas = map.getCanvas();
    for (let y = 100; y < canvas.clientHeight - 140; y += 20) {
      for (let x = 100; x < canvas.clientWidth - 100; x += 20) {
        const feature = map.queryRenderedFeatures([x, y], { layers: ['control-fill'] })[0];
        if (feature?.properties.name.startsWith('Ansarallah-')) return { x, y, name: feature.properties.name, group: feature.properties.control_group, id: feature.id };
      }
    }
  });
  expect(hit).toBeTruthy();
  const box = await page.locator('#map').boundingBox();
  await page.mouse.click(box.x + hit.x, box.y + hit.y);
  await expect(page.locator('.mapboxgl-popup-content h3')).toHaveText(hit.name);
  await expect(page.locator('.mapboxgl-popup-content p')).toHaveText(hit.group);
  expect(await page.evaluate(id => window.__testMap.getFeatureState({ source: 'yemen-areas', id }).selected, hit.id)).toBe(true);
  await page.locator('.mapboxgl-ctrl-zoom-in').click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Reset view' }).click();
  await page.waitForFunction(() => !window.__testMap.isMoving());
  await expect(page.locator('.mapboxgl-popup')).toHaveCount(0);
  const resetCamera = await page.evaluate(() => ({ center: window.__testMap.getCenter().toArray(), zoom: window.__testMap.getZoom() }));
  expect(resetCamera.zoom).toBeCloseTo(originalCamera.zoom, 4);
  expect(resetCamera.center[0]).toBeCloseTo(originalCamera.center[0], 4);
});

test('collapsed source details, unknown diagnostics and refresh preserve camera', async ({ page }) => {
  await ready(page);
  await openInfo(page);
  await page.locator('#diagnostics summary').click();
  await expect(page.locator('#review-list button')).toHaveText(['AA Zuqar Island', 'Hanish Islands']);
  await page.getByRole('button', { name: 'AA Zuqar Island', exact: true }).click();
  await expect(page.locator('.mapboxgl-popup-content h3')).toHaveText('AA Zuqar Island');
  await expect(page.locator('.mapboxgl-popup-content p').first()).toHaveText('Unclassified');
  await expect(page.locator('.mapboxgl-popup-content .small')).toContainText('needs editorial review');
  await page.waitForFunction(() => !window.__testMap.isMoving());
  await openInfo(page);
  const before = await page.evaluate(() => ({ center: window.__testMap.getCenter().toArray(), zoom: window.__testMap.getZoom() }));
  await page.getByRole('button', { name: /Check published data/ }).click();
  await expect(page.locator('#refresh-result')).toContainText('Map view preserved');
  expect(await page.evaluate(() => ({ center: window.__testMap.getCenter().toArray(), zoom: window.__testMap.getZoom() }))).toEqual(before);
  const changed = structuredClone(baseline); changed.features.pop();
  const hash = createHash('sha256').update(JSON.stringify(changed)).digest('hex');
  const changedMetadata = { ...JSON.parse(readFileSync(new URL('../../data/metadata.json', import.meta.url), 'utf8')), feature_count: 51, dataset_sha256: hash, geojson_url: `datasets/${hash}.geojson` };
  await page.route('**/data/metadata.json', route => route.fulfill({ json: changedMetadata }));
  await page.route(`**/datasets/${hash}.geojson`, route => route.fulfill({ json: changed }));
  await page.getByRole('button', { name: /Check published data/ }).click();
  await expect(page.locator('#area-count')).toHaveText('51 areas');
  expect(await page.evaluate(() => window.__testMap.getSource('yemen-areas')._data.features.length)).toBe(51);
  expect(await page.evaluate(() => ({ center: window.__testMap.getCenter().toArray(), zoom: window.__testMap.getZoom() }))).toEqual(before);
  await page.unroute('**/data/metadata.json');
  await page.route('**/data/metadata.json', route => route.fulfill({ status: 503, body: 'Unavailable' }));
  await page.getByRole('button', { name: /Check published data/ }).click();
  await expect(page.locator('#refresh-result')).toContainText('Keeping the displayed snapshot');
  await expect(page.locator('#area-count')).toHaveText('51 areas');
});

test('mobile map, legend, selection and source note have no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ready(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const map = await page.locator('#map-panel').boundingBox(); expect(map.height).toBeGreaterThanOrEqual(400); expect(map.width).toBe(390);
  expect(map.height).toBe(844);
  const datasetFrame = await page.evaluate(() => {
    const map = window.__testMap;
    const frame = { west: Infinity, north: Infinity, east: -Infinity, south: -Infinity };
    const visit = coordinates => {
      if (Array.isArray(coordinates[0])) return coordinates.forEach(visit);
      const point = map.project(coordinates.slice(0, 2));
      frame.west = Math.min(frame.west, point.x); frame.east = Math.max(frame.east, point.x);
      frame.north = Math.min(frame.north, point.y); frame.south = Math.max(frame.south, point.y);
    };
    map.getSource('yemen-areas')._data.features.forEach(feature => visit(feature.geometry.coordinates));
    return frame;
  });
  expect(datasetFrame.west).toBeGreaterThanOrEqual(0); expect(datasetFrame.east).toBeLessThanOrEqual(390);
  expect(datasetFrame.north).toBeGreaterThanOrEqual(0); expect(datasetFrame.south).toBeLessThanOrEqual(844);
  const key = await page.locator('.map-key').boundingBox(); expect(key.x).toBe(12); expect(key.y + key.height).toBe(808);
  await openInfo(page);
  await page.locator('#diagnostics summary').click();
  await page.getByRole('button', { name: 'Hanish Islands', exact: true }).click();
  await expect(page.locator('.mapboxgl-popup-content h3')).toHaveText('Hanish Islands');
  await page.getByRole('button', { name: 'Reset view' }).click();
  await page.waitForFunction(() => !window.__testMap.isMoving());
  await expect(page.locator('.mapboxgl-popup')).toHaveCount(0);
  await expect(page.locator('.source-note')).toContainText('does not represent Crisis Group');
  await page.screenshot({ path: '.cache/mobile.png', fullPage: true });
});

test('source names render as text even when they contain HTML', async ({ page }) => {
  const malicious = structuredClone(baseline);
  malicious.features[0].properties.name = '<img src=x onerror="window.sourceNameExecuted=true">';
  await page.route('**/data/bundled.geojson', route => route.fulfill({ json: malicious }));
  await page.route('**/data/metadata.json', route => route.fulfill({ status: 503, body: 'Offline fixture' }));
  await ready(page);
  await openInfo(page);
  await page.locator('#diagnostics summary').click();
  await page.getByRole('button', { name: malicious.features[0].properties.name, exact: true }).click();
  await expect(page.locator('.mapboxgl-popup-content h3')).toHaveText(malicious.features[0].properties.name);
  expect(await page.locator('.mapboxgl-popup-content img').count()).toBe(0);
  expect(await page.evaluate(() => window.sourceNameExecuted)).toBeUndefined();
});
