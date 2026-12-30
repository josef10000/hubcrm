const version='symples-music-shell-6000.15-transitions'
const shell1200=['/','/music.js','/music.css','/icon.svg','/music.webmanifest','/music180.png?v=60','/music192.png?v=60','/music512.png?v=60','/music1024.png?v=60']
// Reuse the handle for parallel CSS, JS and icon requests in this worker.
let shellHandle2500
function cached2500(key,request){
 const network=()=>fetch(request)
 shellHandle2500??=caches.open(version)
 return shellHandle2500.then(cache=>cache.match(key)).then(response=>response||network(),()=>{
  shellHandle2500=null
  return network()
 })
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(shell1200.map(url=>new Request(url,{cache:'reload'})))
 const script=await cache.match('/music.js')
 if(!script?.headers.get('Content-Type')?.includes('javascript')||/^\s*</.test(await script.text()))throw Error('Invalid Music script')
 const manifest=await (await cache.match('/music.webmanifest')).json()
 if(!manifest.start_url||!(await (await cache.match('/')).text()).includes('<audio'))throw Error('Invalid Music shell')
 // Switch only after validation. Existing players keep their loaded code until navigation.
 await self.skipWaiting()
})()))
self.addEventListener('message',e=>{if(e.data==='activate153')e.waitUntil(self.clients.matchAll({includeUncontrolled:true,type:'window'}).then(all=>all.length===1?self.skipWaiting():undefined))})
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('symples-music-shell-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin===location.origin&&u.pathname==='/vinyl4000.js'&&u.search==='?v=5000'&&e.request.method==='GET'){
  e.respondWith((async()=>{
   const cache=await caches.open(version)
   const cached=await cache.match(e.request)
   if(cached)return cached
   const response=await fetch(e.request)
   if(response.ok&&response.headers.get('Content-Type')?.includes('javascript')){
    const copy=response.clone()
    try{await cache.put(e.request,copy)}catch{}
   }
   return response
  })());return
 }
 if(u.origin===location.origin&&u.pathname==='/'&&e.request.mode==='navigate'){
  if(e.request.method==='POST'&&u.search==='?share900'){
   e.respondWith(receive900(e.request));return
  }
  if(e.request.method==='GET'){
   e.respondWith(cached2500('/',e.request));return
  }
 }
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
 if(u.origin!==location.origin||e.request.method!=='GET'||!shell1200.includes(u.pathname+u.search))return
 e.respondWith(cached2500(e.request,e.request))
})
// Keep incoming files out of server requests, logs and persistent caches.
const inbox900=new Map()
async function receive900(request){
 const target=new URL('/',location.origin)
 try{
  if(Number(request.headers.get('content-length'))>71000000)throw Error()
  const data=await request.formData(),file=data.get('audio')
  const link=((data.get('url')||'')+' '+(data.get('text')||'')).match(/https:\/\/[^\s]+/)?.[0]?.slice(0,1024)
  if(file&&(!/^audio\/(mpeg|mp4|ogg|flac|wav)$/.test(file.type)||file.size>70000000))throw Error()
  if(!file&&!link)throw Error()
  const token=crypto.randomUUID()
  inbox900.clear()
  inbox900.set(token,{file,link,title:String(data.get('title')||'').slice(0,100),until:Date.now()+60000})
  setTimeout(()=>inbox900.delete(token),60000)
  target.hash='take900='+token
 }catch{target.hash='take900=invalid'}
 return Response.redirect(target.href,303)
}
self.addEventListener('message',e=>{
 if(!e.data?.take900||!e.ports[0])return
 const value=inbox900.get(e.data.take900)
 inbox900.delete(e.data.take900)
 e.ports[0].postMessage(value?.until>Date.now()?value:null)
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil(self.clients.matchAll({type:'window'}).then(list=>list[0]?.focus()||self.clients.openWindow('/')))
})
