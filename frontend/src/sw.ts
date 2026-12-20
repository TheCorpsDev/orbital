/// <reference lib="webworker" />
import { clientsClaim } from 'workbox-core'
import { ExpirationPlugin } from 'workbox-expiration'
import { createHandlerBoundToURL, precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { NetworkFirst } from 'workbox-strategies'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> }

// Asset dell'app in cache: Orbital si apre anche offline.
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//] }))

// Letture dell'API: rete prima, ultima risposta in cache se offline.
registerRoute(
  ({ url, request }) => url.pathname.startsWith('/api/v1/') && request.method === 'GET' && !url.pathname.includes('/auth/'),
  new NetworkFirst({
    cacheName: 'orbital-api',
    networkTimeoutSeconds: 6,
    plugins: [new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 7 * 24 * 3600 })],
  }),
)

// Aggiornamento su richiesta dell'utente (avviso "È disponibile una nuova versione").
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting()
})
clientsClaim()

interface PushPayload {
  title: string
  body?: string
  url?: string | null
  silent?: boolean
}

// Notifiche push inviate dal backend (CI fallita, nuove major, PR pronte).
self.addEventListener('push', (event) => {
  const data: PushPayload = event.data ? event.data.json() : { title: 'Orbital' }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body ?? '',
      icon: '/pwa-192.png',
      badge: '/pwa-192.png',
      silent: data.silent ?? false,
      data: { url: data.url ?? '/notifiche' },
    }),
  )
})

// Tocco sulla notifica: porta in primo piano Orbital sulla pagina giusta.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data?.url as string) || '/'
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const existing = windows.find((w) => new URL(w.url).origin === self.location.origin)
      if (existing) {
        await existing.focus()
        await existing.navigate(url)
      } else {
        await self.clients.openWindow(url)
      }
    })(),
  )
})
