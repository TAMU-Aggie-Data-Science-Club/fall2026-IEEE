const version = /* BUILD_VERSION */ null
const files = /* PRECACHE_FILES */ null
const scope = self.registration.scope
const namespace = `entropy:${scope}:`
const cacheName = namespace + version
const appShell = new URL('index.html', scope).href
const assets = new Set(files.map(file => new URL(file, scope).href))

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    await cache.addAll([...assets].map(url => new Request(url, { cache: 'reload' })))
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const existing = await caches.keys()
    await Promise.all(existing.filter(key => key.startsWith(namespace) && key !== cacheName)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const result = await fetch(request, { cache: 'no-cache' })
        if (result.ok) return result
      } catch {
        // The application shell handles an offline navigation.
      }
      const cache = await caches.open(cacheName)
      return (await cache.match(appShell)) ?? Response.error()
    })())
    return
  }

  if (assets.has(request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      // Build assets are immutable files. Request headers can differ between
      // precaching and a module or stylesheet load, even on the same origin.
      return (await cache.match(request.url, { ignoreVary: true })) ?? fetch(request)
    })())
  }
})
