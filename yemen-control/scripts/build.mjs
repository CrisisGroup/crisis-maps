import { fileURLToPath } from 'node:url';
import { mkdir, cp, writeFile, readFile } from 'node:fs/promises';
import { ensureSnapshot } from '../lib/refresh.js';
const root = new URL('../', import.meta.url);
await ensureSnapshot({ directory: fileURLToPath(new URL('data/', root)), snapshotPath: fileURLToPath(new URL('source/yemen_areas_polygons.geojson', root)) });
const dist = new URL('dist/', root);
await mkdir(dist, { recursive: true });
for (const item of ['index.html', 'style.css', 'app.js', 'config.js', 'lib/control-config.js', 'lib/data.js', 'data']) {
  await cp(new URL(item, root), new URL(item, dist), { recursive: true });
}
const token = process.env.MAPBOX_PUBLIC_TOKEN;
if (token) {
  if (!token.startsWith('pk.')) throw new Error('MAPBOX_PUBLIC_TOKEN must be a public pk. token');
  const configFile = new URL('config.js', dist);
  const config = await readFile(configFile, 'utf8');
  await writeFile(configFile, config.replace(/accessToken: '[^']*'/, `accessToken: ${JSON.stringify(token)}`));
}
await writeFile(new URL('deployment.json', dist), JSON.stringify({ refresh_job_configured: process.env.REFRESH_JOB_CONFIGURED === 'true' }));
await writeFile(new URL('.nojekyll', dist), '');
console.log('Built static site in dist/ (relative URLs; no runtime server required).');
