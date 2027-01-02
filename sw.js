// Folk Dance Simulator: works with no signal.
//
// Dance halls often have poor reception, so once someone has visited, the page is kept on their device. The newest copy
// always comes first: this asks the website every time, and only uses the kept copy when all of the new one isn't here in
// 4 seconds. (It goes on coming, and is there the next time.) So nobody is stuck on an old version. The page works the same
// without this file.
// The parts of the page that come later (parts/, src/app/shared/parts.js) are kept as they're fetched. Each one's address
// says which version it is (?v=…), so a kept one is always the right one, and nobody needs to ask the website for it again.
const KEPT = 'folk-dance-1', HOME = new URL('./', self.location).href, EXTRAS = ['manifest.webmanifest', 'app/icon-192.png', 'app/icon-512.png'].map(f => HOME + f);

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(KEPT).then(c => Promise.all([HOME, ...EXTRAS].map(u => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('folk-dance-') && k !== KEPT).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const keep = async (key, answer) => { if (answer.ok && !answer.redirected) await (await caches.open(KEPT)).put(key, answer.clone()); return answer; };
const newestFirst = async (e, key) => {
  const kept = await caches.match(key), fresh = fetch(e.request).then(r => keep(key, r)); if (!kept) return fresh;
  e.waitUntil(fresh.catch(() => {})); return Promise.race([fresh, new Promise(done => setTimeout(done, 4000, null))]).then(r => r || kept, () => kept);
};
// A part: the kept one, if there is one. A new one takes the place of the versions before it. (If the website has moved on since this page was opened, what comes is of another version: it's handed on, and the page
// says so, but it isn't kept under this one's address.)
const part = async (request, url) => {
  const key = request.url, had = await caches.match(key); if (had) return had; const r = await fetch(request); if (!r.ok || r.redirected) return r;
  const v = new URL(key).searchParams.get('v'); if (!v || !(await r.clone().text()).slice(0, 200).includes(`'${v}'`)) return r;
  const c = await caches.open(KEPT); await c.put(key, r.clone()); for (const k of await c.keys()) if (k.url !== key && k.url.split('?')[0] === url) await c.delete(k); return r;
};
self.addEventListener('fetch', e => {
  const { request } = e, url = request.url.split(/[?#]/)[0];
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate' && (url === HOME || url === HOME + 'index.html')) e.respondWith(newestFirst(e, HOME));
  else if (EXTRAS.includes(url)) e.respondWith(newestFirst(e, url));
  else if (url.startsWith(HOME + 'parts/')) e.respondWith(part(request, url));
  // (The lettering never changes, so a kept copy will do.)
  else if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) e.respondWith(caches.match(request).then(k => k || fetch(request).then(r => keep(request, r))));
});
