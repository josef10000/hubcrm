const id = "hub-sorte-v3";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches.open(id).then(async (c) => {
      await c.addAll([
        "/",
        "/192.png",
        "/512.png",
        "/manifest.webmanifest",
        "/ferramentas/conferidor",
      ]);
      const files = new Set();
      for (const path of ["/", "/ferramentas/conferidor"]) {
        const html = await (await c.match(path)).text();
        for (const [, file] of html.matchAll(
          /(?:src|href)="(\/_next\/static\/[^"]+\.(?:js|css)(?:\?[^"]*)?)"/g,
        ))
          files.add(file);
        for (const [file] of html.matchAll(
          /static\/chunks\/[A-Za-z0-9_./%~-]+\.js/g,
        ))
          files.add("/_next/" + file);
      }
      await c.addAll([...files]);
    }),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith("hub-sorte-") && k !== id) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const req = e.request,
    u = new URL(req.url);
  if (
    req.method !== "GET" ||
    u.origin !== location.origin ||
    req.headers.has("rsc") ||
    (u.search && !u.pathname.startsWith("/_next/static/")) ||
    !(
      (req.mode === "navigate" && !/^\/(api|v1|widget)\//.test(u.pathname)) ||
      u.pathname.startsWith("/_next/static/") ||
      u.pathname.endsWith(".png")
    )
  )
    return;
  e.respondWith(
    (async () => {
      const c = await caches.open(id);
      try {
        const r = await fetch(req);
        if (r.ok && !r.redirected) {
          const copy = r.clone();
          try {
            await c.put(req, copy);
            const keys = await c.keys();
            if (keys.length > 125) {
              const old = keys.find(
                (k) =>
                  !["/", "/ferramentas/conferidor"].includes(
                    new URL(k.url).pathname,
                  ),
              );
              if (old) await c.delete(old);
            }
          } catch {}
        }
        return r;
      } catch {
        return (
          (await c.match(req)) ||
          (req.mode === "navigate" && (await c.match("/"))) ||
          Response.error()
        );
      }
    })(),
  );
});
