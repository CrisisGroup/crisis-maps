import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { classifyName, CONTROL_CATEGORIES, UNCLASSIFIED } from '../lib/control-config.js';
import { classifyCollection, validateCollection, polygonOnly, summarize } from '../lib/data.js';
import { convertKml } from '../lib/kml.js';
import { refreshDataset, loadPublished } from '../lib/refresh.js';

const snapshotPath = new URL('../source/yemen_areas_polygons.geojson', import.meta.url);
const outer = [[43.123456789, 13, 0], [44, 13, 0], [44, 14, 0], [43.123456789, 13, 0]];
const hole = [[43.5, 13.2, 1], [43.7, 13.2, 1], [43.6, 13.4, 1], [43.5, 13.2, 1]];
const second = [[45, 14], [46, 14], [46, 15], [45, 14]];
const coord = positions => positions.map(p => p.join(',')).join(' ');
const polygon = (exterior = outer, holes = [hole]) => `<Polygon><outerBoundaryIs><LinearRing><coordinates>${coord(exterior)}</coordinates></LinearRing></outerBoundaryIs>${holes.map(h => `<innerBoundaryIs><LinearRing><coordinates>${coord(h)}</coordinates></LinearRing></innerBoundaryIs>`).join('')}</Polygon>`;
const placemark = (name, geometry, extra = '') => `<Placemark id="original-id"><name>${name}</name>${extra}${geometry}</Placemark>`;
const document = (inside, outside = '') => `<kml xmlns="http://www.opengis.net/kml/2.2"><Document><Folder><name>Yemen Areas</name>${inside}</Folder>${outside}</Document></kml>`;
const mixedKml = document(placemark('YNA (NSF)(Giants Brigade)-Lahij/Taiz', `<MultiGeometry><Point><coordinates>0,0</coordinates></Point>${polygon()}<MultiGeometry><LineString><coordinates>1,1 2,2</coordinates></LineString>${polygon(second, [])}</MultiGeometry></MultiGeometry>`, '<ExtendedData><Data name="note"><value>  original &amp; unchanged  </value></Data><SchemaData><SimpleData name="code">0042</SimpleData></SchemaData></ExtendedData>') + placemark('Point only', '<Point><coordinates>0,0</coordinates></Point>'), `<Folder><name>Other layer</name>${placemark('Other polygon', polygon())}</Folder>`);

test('supplied snapshot baseline and exact original feature preservation', async () => {
  const source = JSON.parse(await readFile(snapshotPath, 'utf8'));
  const classified = classifyCollection(source);
  assert.equal(classified.features.length, 52);
  assert.deepEqual(summarize(classified).geometry_counts, { Polygon: 48, MultiPolygon: 4 });
  for (const [i, feature] of classified.features.entries()) {
    assert.deepEqual(feature.geometry, source.features[i].geometry);
    for (const [key, value] of Object.entries(source.features[i].properties)) assert.deepEqual(feature.properties[key], value);
  }
  assert.deepEqual(summarize(classified).classification_warnings.map(w => w.name), ['AA Zuqar Island', 'Hanish Islands']);
});

test('classification precedence, exact labels, spelling variant and unknowns', () => {
  const cases = [
    ['Ansarallah-Mareb', 'Ansarallah'], ['Ansrallah-N.Abyan', 'Ansarallah'],
    ['STC-Mahrah', 'STC'], ['Southern forces Ataq/Shabwah (STC)', 'Southern forces'],
    ['Southern forces', 'Southern forces'], ['NSF and Giants Brigades Taiz', 'NSF / Giants Brigades'],
    ['YNA (NSF)(Giants Brigade)-Lahij/Taiz', 'NSF / Giants Brigades'], ['YNA-Mareb', 'YNA'], ['YNA*-Socotra', 'YNA'],
    ['KSA Fortified Post', 'KSA fortified post'], ['KSA Fortified Post elsewhere', 'Unclassified'],
    ['AA Zuqar Island', 'Unclassified'], ['Hanish Islands', 'Unclassified'], ['New source wording', 'Unclassified'],
    ['', 'Unclassified'], [null, 'Unclassified'], [' Ansarallah-X', 'Unclassified'],
  ];
  for (const [name, group] of cases) {
    const result = classifyName(name);
    assert.equal(result.control_group, group, String(name));
    assert.equal(result.classification_status, group === 'Unclassified' ? 'needs_review' : 'matched');
    assert.equal(result.control_color, CONTROL_CATEGORIES.find(c => c.group === group).color);
  }
});

test('exact layer selection, mixed components, multipart, holes, precision and attributes', () => {
  const data = convertKml(mixedKml);
  assert.equal(data.features.length, 1);
  const feature = data.features[0];
  assert.deepEqual(feature.geometry, { type: 'MultiPolygon', coordinates: [[outer, hole], [second]] });
  assert.equal(feature.properties.layer, 'Yemen Areas');
  assert.equal(feature.properties.name, 'YNA (NSF)(Giants Brigade)-Lahij/Taiz');
  assert.equal(feature.properties.note, '  original & unchanged  ');
  assert.equal(feature.properties.code, '0042');
  assert.equal(feature.id, 'original-id');
});

test('name is preserved verbatim and unsafe text remains data', () => {
  const name = '  &lt;img src=x onerror=alert(1)&gt;  ';
  const feature = classifyCollection(convertKml(document(placemark(name, polygon())))).features[0];
  assert.equal(feature.properties.name, '  <img src=x onerror=alert(1)>  ');
  assert.equal(feature.properties.control_color, UNCLASSIFIED.color);
  assert.equal(feature.properties.classification_status, 'needs_review');
});

test('geometry collection extraction retains single-component MultiPolygons and holes', () => {
  const geometry = { type: 'MultiPolygon', coordinates: [[outer, hole]] };
  assert.deepEqual(polygonOnly({ type: 'GeometryCollection', geometries: [{ type: 'Point', coordinates: [1, 1] }, geometry] }), geometry);
});

test('malformed, empty, ambiguous, wrong-layer and invalid-coordinate updates reject', () => {
  const valid = document(placemark('STC-X', polygon()));
  const invalid = [
    '', '<html>Not KML</html>', '<kml><Folder>',
    valid.replace('Yemen Areas', 'Yemen cities'),
    valid.replace('</Document>', '<Folder><name>Yemen Areas</name></Folder></Document>'),
    document(placemark('Point', '<Point><coordinates>1,2</coordinates></Point>')),
    document(placemark('STC-X', polygon(outer.slice(0, 3)))),
    document(placemark('STC-X', polygon([[43, 13], [44, 13], [44, 14], [43.1, 13]]))),
    valid.replace('43.123456789', '181'), valid.replace('43.123456789', 'NaN'),
    valid.replace('43.123456789', '43junk'), valid.replace('43.123456789', '1e999'),
    valid.replace('<kml ', '<!DOCTYPE kml><kml '),
  ];
  invalid.forEach(xml => assert.throws(() => convertKml(xml)));
  assert.throws(() => validateCollection({ type: 'FeatureCollection', features: [] }));
});

test('durable 15-minute cache, changing counts and failure preserve last success', async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'yemen-refresh-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  let calls = 0;
  const fetcher = async () => { calls++; return new Response(mixedKml); };
  const first = await refreshDataset({ directory, snapshotPath, fetcher, now: new Date('2026-11-30T12:00:00Z') });
  assert.equal(first.refreshed, true);
  assert.equal(first.metadata.feature_count, 1); // 52 is a baseline, never a live gate.
  assert.equal(first.metadata.fallback_status, 'none');
  const cached = await refreshDataset({ directory, snapshotPath, fetcher, now: new Date('2026-11-30T12:14:59Z') });
  assert.equal(cached.cached, true); assert.equal(calls, 1);
  for (const failing of [async () => { throw new Error('Google unavailable'); }, async () => new Response('<kml>broken'), async () => new Response('Forbidden', { status: 403 }), async () => new Response(document(''))]) {
    const failed = await refreshDataset({ directory, snapshotPath, fetcher: failing, now: new Date('2026-11-30T12:15:00Z') });
    assert.deepEqual(failed.data, first.data);
    assert.equal(failed.metadata.dataset_sha256, first.metadata.dataset_sha256);
    assert.equal(failed.metadata.last_successful_source_fetch_at, first.metadata.last_successful_source_fetch_at);
    assert.equal(failed.metadata.served_snapshot_at, first.metadata.served_snapshot_at);
    assert.equal(failed.metadata.fallback_status, 'last_successful');
    assert.equal(failed.metadata.last_source_check_at, '2026-11-30T12:15:00.000Z');
  }
  const recovered = await refreshDataset({ directory, snapshotPath, fetcher, now: new Date('2026-11-30T12:30:00Z') });
  assert.equal(recovered.refreshed, true); assert.equal(recovered.metadata.refresh_error, null);
  assert.deepEqual((await loadPublished(directory)).data, first.data);
});

test('no successful fetch yet: failure serves bundled snapshot with truthful metadata', async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'yemen-baseline-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const result = await refreshDataset({ directory, snapshotPath, fetcher: async () => { throw new Error('Offline'); } });
  assert.equal(result.metadata.feature_count, 52);
  assert.equal(result.metadata.fallback_status, 'bundled_snapshot');
  assert.equal(result.metadata.last_successful_source_fetch_at, null);
  assert.equal(result.metadata.source_control_date, null);
  assert.deepEqual((await loadPublished(directory)).data, result.data);
});
