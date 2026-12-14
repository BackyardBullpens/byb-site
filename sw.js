// Backyard Bullpens service worker.
// Keeps the site installable and shows a small offline page. It never caches logins or data:
// pages and scripts always come from the network first, so updates show up right away.
const CACHE = 'byb-shell-v1';
const OFFLINE = new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font:16px system-ui;background:#0e0e10;color:#f4f1ec;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px"><div><h2>You are offline</h2><p>Connect to the internet and open Backyard Bullpens again.</p></div>', { headers: { 'content-type': 'text/html; charset=utf-8' } });
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;           // Supabase and CDN go straight to the network
  if (/\/config\.js$/.test(u.pathname)) return;                              // never keep an old config
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => OFFLINE.clone())); return; }
  if (/\/icons\//.test(u.pathname)) {                                        // icons: cache first
    e.respondWith(caches.open(CACHE).then(c => c.match(r).then(m => m || fetch(r).then(res => { c.put(r, res.clone()); return res; }))));
  }
});
