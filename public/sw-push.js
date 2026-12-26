// Web Push notification handler imported by the generated service worker.
// Keeps private reminder text strictly local to the device notification.

self.addEventListener('push', (event) => {
  let payload = {
    title: 'FOUNDER ARC.',
    body: 'Time for one small step today.',
    url: '/',
    tag: 'founder-arc-reminder',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : payload.title,
        body: typeof parsed.body === 'string' && parsed.body.trim() ? parsed.body : payload.body,
        url: typeof parsed.url === 'string' && parsed.url.startsWith('/') ? parsed.url : '/',
        tag: typeof parsed.tag === 'string' && parsed.tag.trim() ? parsed.tag : payload.tag,
      };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      renotify: false,
      data: { url: payload.url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {});
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
