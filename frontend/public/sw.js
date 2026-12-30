// Mitra service worker: lets the chat open without a connection.
// Only our own static files are cached. Conversations never are.
const CACHE = "mitra-v6";
const CHAT = "/chat";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(CHAT)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function store(request, response) {
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;

  // The chat page: always the newest version, or the saved one when offline.
  if (e.request.mode === "navigate") {
    if (url.pathname !== CHAT && url.pathname !== "/src/chat/app.html") return;
    e.respondWith(fetch(e.request).then((r) => store(CHAT, r)).catch(() => caches.match(CHAT)));
    return;
  }

  // Built files have a hash in their name, so a saved copy is never out of date.
  if (url.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => store(e.request, r))));
  }
});
