const version='symples-music-shell-30.0'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['/','/music.js','/music.css','/icon.svg','/music.webmanifest'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('symples-music-shell-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET'||!['/','/music.js','/music.css','/icon.svg','/music.webmanifest'].includes(u.pathname))return
 e.respondWith(fetch(e.request).catch(()=>caches.open(version).then(c=>c.match(u.pathname))))
})
