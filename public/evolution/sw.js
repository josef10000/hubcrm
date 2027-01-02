const name = "evo-shell-v10000",
  files = [
    "index.html",
    "style.css",
    "life.js",
    "life.css",
    "voice.js",
    "app.js?v=10000",
    "essential.js",
    "essential.css",
    "icons.js",
    "pair.js",
    "cloud.js",
    "atlas.js",
    "lens.js",
    "lens.css",
    "figure.js",
    "replay.js",
    "digital.js",
    "digital.css",
    "reading.js",
    "shop.js",
    "closet.js",
    "atelier.js",
    "closet.css",
    "health.js",
    "vault.js",
    "manifest.webmanifest",
    "motion.css",
    "icon.svg",
    "180.png",
    "192.png",
    "512.png",
  ].map((x) => new URL(x, self.registration.scope).href);
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(name).then((c) => c.addAll(files))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("evo-shell-") && k !== name) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  if (e.request.method === "GET" && files.includes(e.request.url))
    e.respondWith(
      caches
        .open(name)
        .then(async (c) => (await c.match(e.request)) || fetch(e.request)),
    );
});
