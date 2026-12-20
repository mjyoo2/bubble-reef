const cache='bubble-reef-pearl-v1-94a28854a769',files=["index.html","game.js","play.js","levels.js","pearl.css","assets/logo.webp","assets/reef.webp","assets/icon-192.png","assets/icon-512.png","assets/friend-1.webp","assets/friend-2.webp","assets/friend-3.webp","assets/friend-4.webp","assets/friend-5.webp","assets/friend-6.webp","assets/fredoka.woff2","assets/fredoka-OFL.txt","assets/jua.woff2","assets/jua-OFL.txt","assets/nunito.woff2","assets/nunito-OFL.txt","assets/pal0.webp","assets/pal1.webp","assets/pal2.webp","assets/sea1.webp","assets/sea2.webp","manifest.webmanifest"];
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('bubble-reef-pearl-v1-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const p=u.pathname.slice(scope.pathname.length)||'index.html';
 if(files.includes(p))e.respondWith(caches.open(cache).then(c=>c.match(p)).then(r=>r||fetch(e.request)));
});