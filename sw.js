// Offline cache for the Latin Roots Trainer. It stores the app's own files only; no personal data.
const CACHE = "latin-roots-v2";
const FILES = ["./", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "fonts/cinzel-latin-500-normal.woff2", "fonts/cinzel-latin-600-normal.woff2", "fonts/source-sans-3-latin-400-normal.woff2", "fonts/source-sans-3-latin-600-normal.woff2", "fonts/source-sans-3-latin-400-italic.woff2"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Serve the saved copy at once; when online, fetch a fresh copy in the background for next time.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(cache =>
    cache.match(req, {ignoreSearch: true}).then(hit => {
      const fresh = fetch(req).then(res => { if (res && res.ok && !res.redirected) cache.put(req, res.clone()); return res; });
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      return fresh.catch(() => req.mode === "navigate" ? cache.match("./") : Response.error());
    })));
});
