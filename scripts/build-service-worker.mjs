// Runs after the web build. Lists every built file so the app can be saved for offline use.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, '..', 'dist');

// Only the built site registers the worker, so development never serves saved, out-of-date files.
const page = join(dist, 'index.html');
const html = await readFile(page, 'utf8');
const register =
  "<script>if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});</script>";
if (!html.includes(register)) await writeFile(page, html.replace('</body>', `${register}</body>`));

const entries = await readdir(dist, { recursive: true, withFileTypes: true });
const files = entries
  .filter((entry) => entry.isFile())
  .map((entry) => relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((file) => file !== 'sw.js' && file !== 'metadata.json' && !file.endsWith('.map'))
  // Some hosts skip folders with this name, and the app doesn't use these files.
  .filter((file) => !file.includes('node_modules/'))
  .sort();

const hash = createHash('sha256');
for (const file of files) hash.update(file).update(await readFile(join(dist, file)));

const toPath = (file) => (file === 'index.html' ? '/' : `/${file}`);
const music = files.filter((file) => file.endsWith('.mp3')).map(toPath);
const shell = files.filter((file) => !file.endsWith('.mp3')).map(toPath);

const template = await readFile(join(here, 'service-worker.js'), 'utf8');
const worker = template
  .replace('__VERSION__', hash.digest('hex').slice(0, 12))
  .replace('__SHELL__', () => JSON.stringify(shell))
  .replace('__MUSIC__', () => JSON.stringify(music));
await writeFile(join(dist, 'sw.js'), worker);

console.log(`Service worker ready: ${shell.length} app files and ${music.length} songs available offline.`);
