// Newest version when online, saved copy when offline. The files in ../cards and ../dice are shared, so they are kept here too.
const C='ten-thousand-1',F=["./", "manifest.json", "engine.js", "../dice/table.js", "../dice/dice.js", "../dice/dice.css", "game.js", "../cards/base.css", "../cards/config.js", "../cards/qrcode.js", "../cards/net.js", "../cards/shell.js", "../cards/f6.woff2", "../cards/f7.woff2", "icon.png", "icon-192.png", "icon-512.png"],mine=u=>['./','../cards/','../dice/'].some(d=>u.startsWith(new URL(d,registration.scope).href));
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!mine(e.request.url))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))});
