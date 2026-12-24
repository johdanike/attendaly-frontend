// Shows notifications while Attendaly is closed. It keeps no pages or data.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let message = {}
  try { message = event.data.json() } catch { /* shown without details */ }
  event.waitUntil(self.registration.showNotification(message.title || 'Attendaly', {
    body: message.body, tag: message.tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { path: message.path },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.path || '/app', self.location.origin)
  if (target.origin !== self.location.origin) return
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (open) => {
    if (!open[0]) return self.clients.openWindow(target.href)
    await open[0].focus()
    return open[0].navigate(target.href).catch(() => undefined)
  }))
})
