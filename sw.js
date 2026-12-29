/* Peli auki ilman nettiä. Sivu haetaan verkosta kun se onnistuu nopeasti, muuten laitteelta. Karttalaatat hoitaa peli itse. */
const V = 'peli-18', KUORI = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => Promise.allSettled(KUORI.map(u => c.add(new Request(u, { cache: 'reload' }))))));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
  await self.clients.claim();
})()));
const kelpaa = (r, sivu) => (r.ok || r.type === 'opaque') && !r.redirected && (!sivu || /text\/html/.test(r.headers.get('content-type') || ''));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), oma = u.origin === location.origin, fontti = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname) || (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/'));
  if (!oma && !fontti) return;
  const sivu = e.request.mode === 'navigate', juuri = new URL('./', location).pathname;
  if (sivu && u.pathname !== juuri && u.pathname !== juuri + 'index.html') return;
  const avain = sivu ? './' : e.request;
  const haku = fetch(e.request).then(async r => {
    if (kelpaa(r, sivu)) { const kopio = r.clone(); try { await (await caches.open(V)).put(avain, kopio); } catch {} }
    return r;
  });
  haku.catch(() => {});
  e.waitUntil(haku.catch(() => {}));
  e.respondWith((async () => {
    const vanha = await (await caches.open(V)).match(avain);
    if (!vanha) return haku;
    if (fontti) return vanha;
    return Promise.race([haku.then(r => r.ok ? r : vanha, () => vanha), new Promise(r => setTimeout(() => r(vanha), 3000))]);
  })());
});
