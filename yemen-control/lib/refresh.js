import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import path from 'node:path';
import { classifyCollection, validateCollection, summarize, SOURCE_URL, SOURCE_PROJECT_URL, SOURCE_LAYER, CACHE_TTL_MS } from './data.js';
import { convertKml } from './kml.js';

const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const atomicJson = async (file, value) => {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  await writeFile(temporary, JSON.stringify(value) + '\n');
  await rename(temporary, file);
};

export async function publishDataset(directory, data, metadata) {
  const serialized = JSON.stringify(data);
  const hash = createHash('sha256').update(serialized).digest('hex');
  const relative = `datasets/${hash}.geojson`;
  const file = path.join(directory, relative);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, serialized + '\n');
  // The immutable GeoJSON is written first; the metadata pointer moves last.
  // Old versions remain available, so an in-flight visitor cannot get a torn pair.
  const complete = { ...metadata, ...summarize(data), dataset_sha256: hash, geojson_url: relative };
  await atomicJson(path.join(directory, 'metadata.json'), complete);
  return complete;
}

export async function loadPublished(directory) {
  const metadata = await readJson(path.join(directory, 'metadata.json'));
  if (!/^datasets\/[a-f0-9]{64}\.geojson$/.test(metadata.geojson_url)) throw new Error('Invalid published data pointer');
  const data = validateCollection(await readJson(path.join(directory, metadata.geojson_url)));
  const hash = createHash('sha256').update(JSON.stringify(data)).digest('hex');
  if (hash !== metadata.dataset_sha256 || data.features.length !== metadata.feature_count) throw new Error('Published data integrity check failed');
  return { data, metadata };
}

export async function ensureSnapshot({ directory, snapshotPath, now = new Date() }) {
  const snapshot = classifyCollection(await readJson(snapshotPath));
  await mkdir(directory, { recursive: true });
  await atomicJson(path.join(directory, 'bundled.geojson'), snapshot);
  try { return await loadPublished(directory); } catch (error) {
    if (error.code !== 'ENOENT') throw error; // Never silently replace corrupt state.
    const metadata = await publishDataset(directory, snapshot, {
      schema_version: 1, source_url: SOURCE_PROJECT_URL, source_layer: SOURCE_LAYER,
      last_successful_source_fetch_at: null, last_source_check_at: null,
      served_snapshot_at: now.toISOString(), source_control_date: null,
      fallback_status: 'bundled_snapshot', refresh_error: null,
      cache_ttl_seconds: CACHE_TTL_MS / 1000,
    });
    return { data: snapshot, metadata };
  }
}

/** Success cache is durable across process restarts/CI runs. Failures never
 * advance last_successful_source_fetch_at or replace a successful dataset. */
export async function refreshDataset({ directory, snapshotPath, fetcher = fetch, now = new Date(), force = false }) {
  const previous = await ensureSnapshot({ directory, snapshotPath, now });
  const lastSuccess = Date.parse(previous.metadata.last_successful_source_fetch_at);
  if (!force && Number.isFinite(lastSuccess) && now.getTime() - lastSuccess < CACHE_TTL_MS) return { ...previous, cached: true, refreshed: false };
  try {
    const response = await fetcher(SOURCE_URL, { signal: AbortSignal.timeout(30000), headers: { Accept: 'application/vnd.google-earth.kml+xml, application/xml, text/xml' } });
    if (!response.ok) throw new Error(`Google source returned HTTP ${response.status}`);
    const body = await response.text();
    if (body.length > 20 * 1024 * 1024) throw new Error('KML exceeds 20 MB safety limit');
    const data = classifyCollection(convertKml(body));
    const metadata = await publishDataset(directory, data, {
      ...previous.metadata, last_source_check_at: now.toISOString(),
      last_successful_source_fetch_at: now.toISOString(), served_snapshot_at: now.toISOString(),
      fallback_status: 'none', refresh_error: null,
    });
    return { data, metadata, cached: false, refreshed: true };
  } catch (error) {
    const metadata = {
      ...previous.metadata, last_source_check_at: now.toISOString(),
      fallback_status: previous.metadata.last_successful_source_fetch_at ? 'last_successful' : 'bundled_snapshot',
      refresh_error: error.message,
    };
    await atomicJson(path.join(directory, 'metadata.json'), metadata);
    return { data: previous.data, metadata, cached: false, refreshed: false };
  }
}
