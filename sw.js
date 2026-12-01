// Offline cache for the Latin Roots Trainer. It stores the app's own files only; no personal data.
const PREFIX = "latin-roots-", CACHE = PREFIX + "v3";
const FILES = ["./", "manifest.json", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "fonts/cinzel-latin-500-normal.woff2", "fonts/cinzel-latin-600-normal.woff2", "fonts/source-sans-3-latin-400-normal.woff2", "fonts/source-sans-3-latin-600-normal.woff2", "fonts/source-sans-3-latin-400-italic.woff2"];
// Files are asked for afresh, past the browser's own short-term store, so an upload is never mistaken for the copy before it.
const all = () => FILES.map(f => new Request(f, {cache: "no-cache"}));
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(all())).then(() => self.skipWaiting()));
});
// Clear out this app's older caches only. Other apps at the same web address keep theirs.
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.indexOf(PREFIX) === 0 && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Serve the saved copy at once; when online, fetch a fresh copy in the background for next time.
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(cache =>
    cache.match(req, {ignoreSearch: true}).then(hit => {
      const asked = req.mode === "navigate" ? fetch(req.url, {cache: "no-cache"}).then(res => res.redirected ? fetch(req) : res) : fetch(req);   // the page itself is always checked with the server
      const fresh = asked.then(res => { if (res && res.ok && !res.redirected) cache.put(req, res.clone()); return res; });
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      // The page itself is missing from the saved copy: something cleared it, so save the whole app again.
      if (req.mode === "navigate") e.waitUntil(cache.addAll(all()).catch(() => {}));
      return fresh.catch(() => req.mode === "navigate" ? cache.match("./") : Response.error());
    })));
});
