// The "service worker": a small helper the browser keeps running next to the
// app once it is installed. It saves copies of the app's own files, so the app
// opens fast and still opens with no internet. Lichess / Chess.com game
// downloads and sign-in always go to the internet as normal.

// Change this name whenever you want every installed copy to throw away its
// old saved files and start fresh.
const CACHE = 'openings-app-v2'

// The bare minimum needed to open the app offline.
const START = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(START)))
  self.skipWaiting()
})

// Delete files saved by older versions of the app.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  const ownFile = url.origin === self.location.origin
  if (!ownFile && !FONT_HOSTS.includes(url.hostname)) return // APIs: leave alone
  if (url.pathname.endsWith('.apk')) return // the Android download: always fresh

  // Opening the app itself: try the internet first (so updates show up
  // straight away), fall back to the saved copy when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put('./index.html', copy))
          return res
        })
        .catch(() => caches.match('./index.html')),
    )
    return
  }

  // Everything else (code, styles, Stockfish, the openings list, fonts):
  // answer from the saved copy at once, and refresh that copy in the background.
  event.respondWith(
    caches.open(CACHE).then(async (c) => {
      const saved = await c.match(req)
      const fresh = fetch(req)
        .then((res) => {
          if (res.ok || res.type === 'opaque') c.put(req, res.clone())
          return res
        })
        .catch(() => saved)
      return saved || fresh
    }),
  )
})
