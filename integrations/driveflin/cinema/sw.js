// Only public assets. Never cache sessions, artwork, streams or API responses.
const build='__PLAY_BUILD__'
const cacheName='symples-static-'+build
const scripts=['/play.js','/play-qr.js'].map(path=>path+'?v='+build)
const assets=[...scripts,'/play.svg','/play180.png','/play192.png','/play512.png','/play.webmanifest']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await Promise.all(assets.map(async path=>{
  const response=await fetch(path,{cache:'reload',credentials:'omit'})
  const type=response.headers.get('Content-Type')||''
  if(!response.ok||response.redirected||!type.includes(scripts.includes(path)?'javascript':path.includes('manifest')?'json':'image/'))throw Error('Invalid Play asset')
  await cache.put(path,response)
 }))
})()))
// Let existing players finish before switching versions.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('symples-static-')&&name!==cacheName)await caches.delete(name)
 await self.clients.claim()
})()))
function offline(){
 return new Response(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Symples Play</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#090a13">
<style>*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% 0%,#341d25,transparent 64%),#09090e;color:white;font:16px system-ui;display:grid;place-items:center;min-height:100vh;min-height:100dvh;text-align:center}main{padding:24px;max-width:380px}img{vertical-align:middle;margin-right:8px}strong{font-size:19px;letter-spacing:-.04em}h1{margin:40px 0 8px;letter-spacing:-.05em}p{color:#c7c4cc;line-height:1.5;margin:0 0 28px}button{background:#ffa382;color:#211011;border:0;border-radius:40px;font:600 16px system-ui;padding:15px 23px}</style>
<main><strong><img src="/play.svg" width="36" height="36" alt="">Symples Play</strong><h1>Sem conexão</h1><p>Para abrir a biblioteca e assistir, conecte-se à internet.</p><button>Tentar novamente</button></main>
<script>document.querySelector('button').onclick=()=>location.reload();addEventListener('online',()=>location.reload(),{once:true})</script></html>`,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
}
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url)
 if(r.method!=='GET'||u.origin!==location.origin||r.headers.has('range'))return
 if(r.mode==='navigate'&&['/','/gestao','/ativar'].includes(u.pathname)){
  event.respondWith(fetch(r).catch(offline))
 }else if(assets.includes(u.pathname+u.search)){
  event.respondWith(caches.match(r,{cacheName}).catch(()=>null).then(hit=>hit||fetch(r)))
 }
})
