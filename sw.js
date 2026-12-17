// Network first, so updates arrive; cache is used when offline.
const CACHE='pulsepath-4.1',FILES=["./", "index.html", "manifest.webmanifest", "js/data.js", "js/services.js", "js/csv.js", "js/share.js", "js/library.js","vendor/bootstrap.min.css","vendor/bootstrap.bundle.min.js","css/app.css","js/icons.js","i18n/info.nl.js","i18n/info.de.js","js/info.js","js/recovery.js","js/game.js", "../assets/brand/pulsepath-logo-dark.png", "../assets/brand/pulsepath-logo-light.png", "../assets/brand/icon-180.png", "../assets/brand/icon-192.png", "../assets/brand/icon-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('pulsepath-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.location.origin))return;
e.respondWith(fetch(r).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy))}return res}).catch(()=>caches.match(r,{ignoreSearch:true})))});
