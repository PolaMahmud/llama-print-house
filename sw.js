// Pages always come from the network first, so a new version shows at once. The saved copy is only for when there is no internet.
// scripts/finish.mjs fills in VERSION and SHELL after each build.
const VERSION = 'cb77900acd', SHELL = ["./","manifest.webmanifest","assets/index-B6ohABVn.js","assets/index-DmkVtRYJ.css"];
const APP = 'llama-app-' + VERSION, FILES = 'llama-files';
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
const tidy = () => caches.keys().then(k => Promise.all(k.filter(n => n !== APP && n !== FILES).map(n => caches.delete(n))));
self.addEventListener('activate', e => e.waitUntil(tidy().then(() => self.clients.claim())));
const saved = (name, key) => caches.open(name).then(c => c.match(key));
const keep = (name, key, r) => { if (r.ok) { const c = r.clone(); caches.open(name).then(x => x.put(key, c)); } return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Book photos in the shop's own storage also have a new name whenever they change. They are asked for in a way that lets the answer be checked before it is kept.
  if (e.request.method === 'GET' && u.hostname.endsWith('.supabase.co') && u.pathname.startsWith('/storage/v1/object/public/book-photos/')) { e.respondWith(saved(FILES, u.href).then(hit => hit || fetch(u.href, { mode: 'cors', credentials: 'omit' }).then(r => keep(FILES, u.href, r)))); return; }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // prices and orders are never saved here
  if (e.request.mode === 'navigate') { e.waitUntil(tidy()); e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => keep(APP, './', r)).catch(() => saved(APP, './'))); return; }
  // Covers, icons and fonts have a new name whenever they change, so a saved one is always right.
  if (/\.(webp|png|woff2)$/.test(u.pathname)) { e.respondWith(saved(FILES, e.request).then(hit => hit || fetch(e.request).then(r => keep(FILES, e.request, r)))); return; }
  e.respondWith(saved(APP, e.request).then(hit => hit || fetch(e.request)));
});
// A new order, sent by the "alert" function. The words come with it, in this phone's language. Android shows nothing of the shop if a push has no notice, so there is always one.
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch { /* the plain notice below */ }
  e.waitUntil(self.registration.showNotification(d.title || 'Llama Print House', { body: d.body || '', tag: d.tag || 'llama', lang: d.lang, dir: d.dir || 'auto', icon: 'icons/llama-v2-192.png', badge: 'icons/llama-badge-v1.png', vibrate: [120, 60, 120], data: { to: /^[a-z-]+$/.test(d.to) ? d.to : 'admin' } })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const to = e.notification.data?.to || 'admin';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); if (!c) return self.clients.openWindow('./#' + to); await c.focus().catch(() => {}); c.postMessage({ go: to }); })); });
