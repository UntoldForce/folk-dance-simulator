// Folk Dance Simulator: works with no signal.
//
// Dance halls often have poor reception, so once someone has visited, the page is kept on their device. The newest copy
// always comes first: this asks the website every time, and only uses the kept copy when the website doesn't answer
// (or takes over 4 seconds). So it can't leave anyone stuck on an old version. The page works the same without this file.
const KEPT = 'folk-dance-1', HOME = new URL('./', self.location).href, EXTRAS = ['manifest.webmanifest', 'app/icon-192.png', 'app/icon-512.png'].map(f => HOME + f);

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(KEPT).then(c => Promise.all([HOME, ...EXTRAS].map(u => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('folk-dance-') && k !== KEPT).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const keep = async (key, answer) => { if (answer.ok && !answer.redirected) await (await caches.open(KEPT)).put(key, answer.clone()); return answer; };
const newestFirst = async (request, key) => {
  const kept = await caches.match(key), fresh = fetch(request).then(r => keep(key, r));
  if (!kept) return fresh;
  return Promise.race([fresh, new Promise(done => setTimeout(done, 4000, null))]).then(r => r || kept, () => kept);
};
self.addEventListener('fetch', e => {
  const { request } = e, url = request.url.split(/[?#]/)[0];
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate' && (url === HOME || url === HOME + 'index.html')) e.respondWith(newestFirst(request, HOME));
  else if (EXTRAS.includes(url)) e.respondWith(newestFirst(request, url));
  // (The lettering never changes, so a kept copy will do.)
  else if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) e.respondWith(caches.match(request).then(k => k || fetch(request).then(r => keep(request, r))));
});
