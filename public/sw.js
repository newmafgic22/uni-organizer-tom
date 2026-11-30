// Service Worker: Uni-Organizer offline nutzbar machen.
// Seiten: erst Netz, sonst die zuletzt gespeicherte Fassung. Programmdateien (_next/static): aus dem Speicher.
const SEITEN = "uni-seiten-v1";
const STATISCH = "uni-statisch-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((n) => ![SEITEN, STATISCH].includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

/** RSC-Anfragen (Seitenwechsel in der App) getrennt von HTML speichern, ohne den wechselnden _rsc-Parameter */
function schluessel(req) {
  const u = new URL(req.url);
  u.searchParams.delete("_rsc");
  if (req.headers.get("RSC") === "1") u.searchParams.set("__rsc", req.headers.get("Next-Router-Prefetch") ? "p" : "1");
  return u.toString();
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.startsWith("/api/") || u.pathname.startsWith("/login") || u.pathname.startsWith("/auth") || u.pathname === "/sw.js") return;

  if (u.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.open(STATISCH).then(async (c) => {
        const treffer = await c.match(req);
        if (treffer) return treffer;
        const r = await fetch(req);
        if (r.ok) c.put(req, r.clone());
        return r;
      }),
    );
    return;
  }

  // Seiten und RSC: Netz zuerst, bei Erfolg speichern; offline die gespeicherte Fassung
  const key = schluessel(req);
  e.respondWith(
    (async () => {
      const c = await caches.open(SEITEN);
      try {
        const r = await fetch(req);
        // Weiterleitungen (z. B. zum Login) nicht speichern
        if (r.ok && !r.redirected && r.type === "basic") c.put(key, r.clone());
        return r;
      } catch (err) {
        const treffer = await c.match(key, { ignoreVary: true });
        if (treffer) return treffer;
        // RSC fehlt offline: Next lädt dann die ganze Seite neu, die kommt als HTML aus dem Speicher
        if (req.mode === "navigate") {
          const u2 = new URL(req.url);
          u2.searchParams.delete("_rsc");
          const html = (await c.match(u2.toString(), { ignoreVary: true })) ?? (await c.match(new URL("/lernen", location.origin).toString(), { ignoreVary: true }));
          if (html) return html;
        }
        throw err;
      }
    })(),
  );
});

// "Offline speichern": Liste von Seiten vorab laden (HTML)
self.addEventListener("message", (e) => {
  if (e.data?.typ !== "vorladen") return;
  const urls = e.data.urls ?? [];
  e.waitUntil(
    (async () => {
      const c = await caches.open(SEITEN);
      let n = 0;
      for (const url of urls) {
        try {
          const r = await fetch(url, { credentials: "same-origin" });
          if (r.ok && !r.redirected) await c.put(new URL(url, location.origin).toString(), r);
        } catch {}
        n++;
        if (n % 5 === 0 || n === urls.length) e.source?.postMessage({ typ: "fortschritt", n, gesamt: urls.length });
      }
    })(),
  );
});
