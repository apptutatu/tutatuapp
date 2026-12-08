// Service worker mínimo: guarda la app para que abra rápido y funcione sin señal.
const CACHE = 'tutatu-v2'
const ROOT = new URL('./', self.location).href
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll([ROOT, ROOT + 'manifest.webmanifest', ROOT + 'icon.svg'])))
  self.skipWaiting()
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))))
  self.clients.claim()
})
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone()
        caches.open(CACHE).then((c) => c.put(req, copy))
        return res
      })
      .catch(() => caches.match(req).then((r) => r || caches.match(ROOT)))
  )
})
// Notificaciones push (se activan cuando conectes las claves VAPID; ver docs/PASOS.md)
self.addEventListener('push', (e) => {
  const data = e.data ? e.data.json() : { title: 'TUTATU', body: 'Tienes una novedad' }
  e.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: ROOT + 'icon-192.png', data: data.url || ROOT }))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.openWindow(e.notification.data || ROOT))
})
