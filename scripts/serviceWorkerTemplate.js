// Formism's service worker (decisions/0040). This is a TEMPLATE: at build time scripts/serviceWorker.ts
// fills in the version and the list of files, and writes it to dist/sw.js. It lets the app open with no
// connection once it has been loaded, and never swaps versions under someone's feet: a new version waits
// until the page asks for it (the "Reload to update" prompt).

const VERSION = '__VERSION__'
const CACHE = 'formism-' + VERSION
const FILES = __FILES__
// How long to wait for the network before opening the saved copy of the page (a poor connection).
const NETWORK_WAIT_MS = 4000
// Look files up by address alone: a script loaded by the page can differ in headers from the copy saved
// during install, and a server's "Vary" header would then make a saved file look like a miss.
const MATCH = { ignoreVary: true }

self.addEventListener('install', (event) => {
  // Not skipWaiting(): a new version waits for the page's go-ahead (the message below).
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)))
})

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith('formism-') && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  event.respondWith(request.mode === 'navigate' ? page(request) : file(request))
})

// A page address (any of them: the app draws its own screens): the network when it answers, so an online
// visitor always gets the newest version, and the saved copy of the app when it does not.
async function page(request) {
  try {
    return await Promise.race([fetch(request), new Promise((_, reject) => setTimeout(reject, NETWORK_WAIT_MS))])
  } catch {
    return (await caches.match('/', MATCH)) ?? Response.error()
  }
}

// Everything else (scripts and styles with a content hash in their name, icons): the saved copy first.
async function file(request) {
  return (await caches.match(request, MATCH)) ?? fetch(request)
}
