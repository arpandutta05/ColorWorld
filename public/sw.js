const cacheName = "dutta1";
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    request.headers.has("range")
  )
    return;
  const cache = caches.open(cacheName);
  const immutable = url.pathname.startsWith("/assets/");
  // Only fingerprinted assets can be reused without checking for updates.
  const result = (async () => {
    if (immutable) {
      const hit = await (await cache).match(request);
      if (hit) return { response: hit };
    }
    try {
      const response = await fetch(request);
      if (!response.ok) return { response };
      const copy = response.clone();
      return {
        response,
        write: cache.then((store) => store.put(request, copy)),
      };
    } catch (error) {
      const store = await cache;
      const cached =
        (await store.match(request)) ||
        (request.mode === "navigate" && (await store.match("/")));
      if (!cached) throw error;
      return { response: cached };
    }
  })();
  event.respondWith(result.then(({ response }) => response));
  event.waitUntil(result.then(({ write }) => write).catch(() => {}));
});
