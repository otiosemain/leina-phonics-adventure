/* Leina's Phonics Adventure — lightweight service worker.
   HTML/navigation: network-first (updates show immediately). img/*: stale-while-revalidate.
   Only same-origin GET requests are handled; Firebase/Google auth and everything else passes through untouched. */
const CACHE = "leina-phonics-app-v3";
self.addEventListener("install", e => { self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("leina-phonics-app-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;
  const isHTML = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");
  if (isHTML) {
    e.respondWith(fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match("./index.html"))));
    return;
  }
  if (/\/img\//.test(url.pathname) || /manifest\.webmanifest$/.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(cached => {
      const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()).catch(() => {}); return res; }).catch(() => cached);
      return cached || net;
    })));
  }
});
