const CACHE_NAME = "ponte-static-v2";

const OFFLINE_PAGE = "/offline.html";

const STATIC_ASSETS = [
  OFFLINE_PAGE,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );

  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );

  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // Abertura de página: sempre pela rede. Sem internet, mostra a tela de "sem conexão".
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE_PAGE)) || Response.error())
    );
    return;
  }

  // Não fazer cache de páginas autenticadas ou APIs nesta primeira versão.
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/dashboard") ||
    url.pathname.startsWith("/mensagens") ||
    url.pathname.startsWith("/perfil") ||
    url.pathname.startsWith("/meus-")
  ) {
    return;
  }

  event.respondWith(
    fetch(request).catch(async () => (await caches.match(request)) || Response.error())
  );
});
