/* Reelix service worker — safe, production-only offline support.
   Rules that keep it from breaking the app:
     1. Cross-origin requests (Google Fonts, m.media-amazon images, anything not
        same-origin) are NOT intercepted — they go straight to the network.
     2. respondWith() always resolves to a real Response, never undefined.
   Strategies:
     • /imdb API   -> stale-while-revalidate (instant + background refresh)
     • app shell   -> cache-first, cached on first load (offline after visit) */
const SHELL = "reelix-shell-v2";
const DATA = "reelix-data-v2";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(["/", "/index.html"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![SHELL, DATA].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function staleWhileRevalidate(req) {
  const cache = await caches.open(DATA);
  const cached = await cache.match(req);
  const network = fetch(req)
    .then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; })
    .catch(() => null);
  return cached || (await network) ||
    new Response(JSON.stringify({ titles: [] }), { headers: { "Content-Type": "application/json" } });
}

async function shell(req) {
  const cache = await caches.open(SHELL);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && res.ok && res.type === "basic") cache.put(req, res.clone());
    return res;
  } catch (_) {
    return (await caches.match("/index.html")) || Response.error();
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Leave every cross-origin request alone (fonts, posters, etc.).
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/imdb")) { e.respondWith(staleWhileRevalidate(req)); return; }
  e.respondWith(shell(req));
});
