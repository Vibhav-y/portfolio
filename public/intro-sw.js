// This worker exists only so the home page can tell a hard refresh from any
// other load. A hard refresh (Shift + reload) bypasses service workers, so the
// page comes up without one; a normal refresh, a later visit or back/forward
// comes up with one. The home page reads that before its first paint and
// plays the opening only when no worker is in control (components/home/introGate.js).
//
// It caches nothing and handles no requests: every fetch goes to the network
// exactly as it would without it.

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))
