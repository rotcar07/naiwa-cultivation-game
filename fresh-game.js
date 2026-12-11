self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;

  const url = new URL(request.url);
  // GitHub Pages applies its own CDN cache rules, so fetch through a unique URL.
  url.searchParams.set('_fresh', crypto.randomUUID());
  const headers = new Headers(request.headers);
  headers.delete('If-Modified-Since');
  headers.delete('If-None-Match');
  event.respondWith(fetch(url, {
    cache: 'no-store',
    headers,
    credentials: request.credentials,
    redirect: request.redirect,
    signal: request.signal,
  }).then((response) => {
    if (!response.ok || response.type === 'opaque' || response.redirected) return response;
    const responseHeaders = new Headers(response.headers);
    responseHeaders.set('Cache-Control', 'no-store');
    responseHeaders.delete('Content-Encoding');
    responseHeaders.delete('Content-Length');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  }));
});
