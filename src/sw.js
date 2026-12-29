// Lets the app open without a connection. tools/homeScreen.js fills in the
// version and the file list at build time.
const CACHE = 'app-__VERSION__';
const FILES = ['__FILES__'];
const PAGE_TIMEOUT_MS = 3000;

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })))
      )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((name) => name !== CACHE).map((n) => caches.delete(n))
        )
      )
      .then(() => self.clients.claim())
  );
});

// The newest page when there is a connection, the saved one when there isn't.
const page = (request) =>
  fetch(request, { signal: AbortSignal.timeout(PAGE_TIMEOUT_MS) }).catch(
    async () => (await caches.match('/')) ?? Response.error()
  );

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Game data is not ours to keep: the app saves the last schedule itself.
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/api/')
  ) {
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(page(request));
  } else if (FILES.includes(url.pathname)) {
    // These have a hash in their name, so a saved copy is never out of date.
    event.respondWith(
      caches.match(request).then((saved) => saved ?? fetch(request))
    );
  }
});

// Sent by the alerts worker, see alerts/messages.js.
self.addEventListener('push', (event) => {
  const { title, body, tag, url } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag, // a correction replaces the message it corrects
      data: { url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(([open]) =>
        open
          ? open.focus()
          : self.clients.openWindow(event.notification.data.url)
      )
  );
});
