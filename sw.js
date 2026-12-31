// Keeps a copy of the game on the device, so it starts with no internet.
// With internet it always checks for a newer version first, and gives up after 3 seconds if the connection is poor.
const CACHE = 'cat-city-2';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-round-512.png',
  ...['main', 'state', 'build', 'world', 'sky', 'actors', 'player', 'controls', 'town', 'critters', 'props', 'rivals', 'quests', 'rewards', 'fx', 'audio', 'vendor/three.module.min', 'vendor/three.core.min'].map(f => 'js/' + f + '.js')];
let useCopy = false;   // decided when the page opens, so one visit never mixes old and new files

self.addEventListener('install', e => e.waitUntil(Promise.all(FILES.map(f => fresh(new URL(f, self.registration.scope).href, 60000))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(names => Promise.all(names.filter(n => n.startsWith('cat-city-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));

const copy = url => caches.open(CACHE).then(c => c.match(url, { ignoreSearch: true }));
// Fetches the newest version and keeps a copy of it.
async function fresh(url, patience = 3000) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), patience);
  try {
    const r = await fetch(url, { cache: 'no-cache', signal: stop.signal }); if (!r.ok) throw Error(r.status);
    // no-cache makes the page ask here every time, so an update reaches everyone on their next visit
    const body = await r.blob(), make = () => new Response(body, { headers: { 'content-type': r.headers.get('content-type') || '', 'cache-control': 'no-cache' } });
    await (await caches.open(CACHE)).put(url.split('?')[0], make()); return make();
  } finally { clearTimeout(timer); }
}
self.addEventListener('fetch', e => {
  const url = e.request.url; if (e.request.method !== 'GET' || !url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const opening = e.request.mode === 'navigate';
    if (!useCopy || opening) try { const r = await fresh(url); if (opening) useCopy = false; return r; } catch { if (opening) useCopy = true; }
    return await copy(url) || (opening && await copy('./')) || fetch(e.request);
  })());
});
