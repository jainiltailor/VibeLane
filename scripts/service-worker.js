/* Makes VibeLane work without internet. VERSION, SHELL and MUSIC are filled in by the build. */
const VERSION = '__VERSION__';
const SHELL = __SHELL__;
const MUSIC = __MUSIC__;

const SHELL_CACHE = `vibelane-shell-${VERSION}`;
const MUSIC_CACHE = 'vibelane-music';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL)));
});

// A new version takes over once every VibeLane tab is closed, so it never changes mid-drive.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith('vibelane-shell-') && name !== SHELL_CACHE) await caches.delete(name);
      }
      await self.clients.claim();

      const music = await caches.open(MUSIC_CACHE);
      const saved = new Set((await music.keys()).map((request) => new URL(request.url).pathname));
      for (const path of saved) if (!MUSIC.includes(path)) await music.delete(path);
      for (const path of MUSIC) {
        // A failed download is tried again next time. The song still streams when online.
        if (!saved.has(path)) await music.add(path).catch(() => {});
      }
    })(),
  );
});

/** Audio players ask for pieces of a file, and Safari won't play unless it gets exactly that piece. */
async function pieceOf(response, range) {
  const data = await response.arrayBuffer();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const size = data.byteLength;
  let start = match && match[1] ? Number(match[1]) : 0;
  let end = match && match[2] ? Number(match[2]) : size - 1;
  if (match && !match[1] && match[2]) {
    start = Math.max(0, size - Number(match[2]));
    end = size - 1;
  }
  end = Math.min(end, size - 1);
  if (!match || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(data.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function respond(request) {
  const url = new URL(request.url);
  // Every screen is the same page, so any address opens offline.
  const cached = await caches.match(request.mode === 'navigate' ? '/' : url.pathname);
  if (!cached) return fetch(request);
  const range = request.headers.get('Range');
  return range ? pieceOf(cached, range) : cached;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(respond(request));
});
