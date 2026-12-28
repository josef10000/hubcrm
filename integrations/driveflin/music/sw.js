const version='symples-music-shell-402.0'
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(['/','/music.js','/music.css','/icon.svg','/music.webmanifest','/music180.png?v=60','/music192.png?v=60','/music512.png?v=60','/music1024.png?v=60'].map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('message',e=>{if(e.data==='activate153')e.waitUntil(self.skipWaiting())})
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
 if(u.origin!==location.origin||e.request.method!=='GET'||!['/','/music.js','/music.css','/icon.svg','/music.webmanifest','/music180.png?v=60','/music192.png?v=60','/music512.png?v=60','/music1024.png?v=60'].includes(u.pathname+u.search))return
 e.respondWith(caches.open(version).then(async c=>(await c.match(e.request))||fetch(e.request)))
})
