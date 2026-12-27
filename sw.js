/* Peli auki ilman nettiä. Sivu haetaan verkosta kun se onnistuu nopeasti, muuten laitteelta. Karttalaatat hoitaa peli itse. */
const V = 'peli-1', KUORI = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(KUORI))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const oma = u.origin === location.origin, fontti = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!oma && !fontti) return;
  e.respondWith((async () => {
    const c = await caches.open(V), avain = e.request.mode === 'navigate' ? './' : e.request, vanha = await c.match(avain);
    if (fontti && vanha) return vanha;
    const haku = fetch(e.request).then(r => { if (r.ok) c.put(avain, r.clone()); return r; });
    if (!vanha) return haku;
    haku.catch(() => {});
    return Promise.race([haku.catch(() => vanha), new Promise(r => setTimeout(() => r(vanha), 2500))]);
  })());
});
