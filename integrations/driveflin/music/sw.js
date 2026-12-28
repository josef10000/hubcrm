const version='symples-music-shell-54.0.1'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['/','/music.js','/music.css','/icon.svg','/music.webmanifest'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('symples-music-shell-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.destination==='image'&&u.hostname==='coverartarchive.org'){
  e.respondWith((async()=>{
   const cache=await caches.open('music-covers30')
   const saved=await cache.match(e.request)
   if(saved)return saved
   const response=await fetch(e.request)
   if(response.ok||response.type==='opaque'){
    try{const keys=await cache.keys();if(keys.length>=40)await cache.delete(keys[0]);await cache.put(e.request,response.clone())}catch{}
   }
   return response
  })());return
 }
 if(u.origin!==location.origin||e.request.method!=='GET'||!['/','/music.js','/music.css','/icon.svg','/music.webmanifest'].includes(u.pathname))return
 e.respondWith(fetch(e.request).catch(()=>caches.open(version).then(c=>c.match(u.pathname))))
})
