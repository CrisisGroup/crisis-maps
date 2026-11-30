import { fileURLToPath } from 'node:url';
import { refreshDataset } from '../lib/refresh.js';
const root = new URL('../', import.meta.url);
const result = await refreshDataset({
  directory: fileURLToPath(new URL('data/', root)),
  snapshotPath: fileURLToPath(new URL('source/yemen_areas_polygons.geojson', root)),
  force: process.argv.includes('--force'),
});
console.log(JSON.stringify({ cached: result.cached, refreshed: result.refreshed, ...result.metadata }, null, 2));
// Fallback is a successful publication outcome: CI must deploy its status, too.
// --require-success is useful for explicitly checking source reachability.
if (process.argv.includes('--require-success') && !result.refreshed && !result.cached) process.exitCode = 1;
