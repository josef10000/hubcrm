import {karaokeBundle} from './karaoke-build.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export const musicFile=name=>readFileSync(new URL(name,import.meta.url),'utf8')
// The logo can move during bundle download. Only these exact bytes are
// authorised as an inline script by the two application shells.
export const uiMotion='"use strict";\n'+musicFile("../../../src/shared/motion/symples-ui.js").replace(/\r\n/g,'\n')
export const brandMotion=musicFile("../../../public/symples-motion.js").replace(/\r\n/g,'\n')
export const motionSource="'sha256-"+createHash('sha256').update(brandMotion).digest('base64')+"'"
export function withMotion(page){
 const marker='<a id="openingRetry" hidden href="">Tentar novamente</a>'
 if(!page.includes(marker)||/<\/script/i.test(brandMotion))throw Error('Invalid opening template')
 return page.replace(marker,()=>marker+'<script>'+brandMotion+'</script>')
}
export function musicRoutes(){
 const files={'/acoustic-worker.js':['chromaprint/worker.js','text/javascript'],'/rusty_chromaprint_wasm_bg.js':['chromaprint/rusty_chromaprint_wasm_bg.js','text/javascript'],'/chromaprint-license.txt':['chromaprint/LICENSE.txt','text/plain'],'/':['index.html','text/html; charset=utf-8'],'/music.js':['app.js','text/javascript'],'/music.css':['music.css','text/css'],'/music.webmanifest':['music.webmanifest','application/manifest+json'],'/music-sw.js':['sw.js','text/javascript'],'/icon.svg':['icon.svg','image/svg+xml'],'/tags.js':['jsmediatags.min.js','text/javascript']}
 const bundle=karaokeBundle(),split=bundle.indexOf('function installRoom300(')
 if(split<0)throw Error('Missing room module')
 const values=Object.entries(files).map(([path,[name,type]])=>[path,[(name==='index.html'?withMotion(musicFile(name)):name==='app.js'?uiMotion+musicFile(name):musicFile(name))+(name==='music.css'?musicFile('../cinema/admin.css')+musicFile('../cinema/menu900.css'):'')+(name==='app.js'?'\n'+musicFile('../cinema/id.js').replace('export function','function')+'\n'+musicFile('../cinema/menu900.js')+'\n'+musicFile('experience.js')+'\n'+bundle.slice(0,split-1)+'\n'+musicFile('recognition.js'):''),type]])
 values.push(['/music-room4000.js',["'use strict';\n"+bundle.slice(split),'text/javascript']],['/vinyl4000.js',[musicFile('studio-three.min.js')+'\n'+musicFile('vinyl4000.js'),'text/javascript']])
 values.push(['/chromaprint.wasm',[readFileSync(new URL('./chromaprint/rusty_chromaprint_wasm_bg.wasm',import.meta.url),'base64'),'application/wasm']])
 for(const size of [180,192,512,1024])values.push(['/music'+size+'.png',[readFileSync(new URL('music'+size+'.png',import.meta.url),'base64'),'image/png']])
 values.push(['/batch54',['<!doctype html><script src="/tags.js"></script><script src="/batch54.js"></script>','text/html']])
 values.push(['/batch54.js',[musicFile('recognition.js').split('function similarity51')[0]+'\n'+musicFile('batch-client.js'),'text/javascript']])
 return `
const musicFiles:Record<string,[string,string]>=${JSON.stringify(Object.fromEntries(values))}
app.use("*",async(c,next)=>{
 const url=new URL(c.req.url)
 const music=url.hostname==='music.hubsymples.com.br'||url.hostname==='127.0.0.1'&&url.port==='8802'
 if(!music)return next()
 const path=url.pathname
 if(path==="/task54"&&c.req.method==="GET")return stream54(c,url.searchParams.get("id")||"")
 if(['/cinema/start','/cinema/login','/cinema/claim','/cinema/me','/cinema/lock','/cinema/enter','/cinema/music','/cinema/bridge','/cinema/passport','/cinema/weather','/cinema/exit','/play-qr.js'].includes(path))return next()
 if(c.req.method!=='GET'||!Object.hasOwn(musicFiles,path))return c.notFound()
 // Throttle empty-catalog refreshes and anonymous aggregate playback diagnostics. No user data in the response.
 if(path==='/'&&url.hostname==='music.hubsymples.com.br'&&c.env.DB){
  const env=c.env
  c.executionCtx.waitUntil((async()=>{
   const row=await env.DB.prepare("SELECT Value FROM Config WHERE Key='MusicReport'").first<string>('Value')
   if(row&&!JSON.parse(row).count&&Date.now()-JSON.parse(row).at>900000){
    const auth=await connectedEnv(env)
    if(auth.GDRIVE_REFRESH_TOKEN)await scanMusic(auth,true)
   }else if(row&&JSON.parse(row).count){
    const at=Date.now()
    const lock=await env.DB.prepare("INSERT INTO Config VALUES('MusicProbeAt',?) ON CONFLICT(Key) DO UPDATE SET Value=excluded.Value WHERE CAST(Value AS INTEGER)<?").bind(String(at),at-86400000).run()
    if(!lock.meta.changes)return
    const auth=await connectedEnv(env)
    if(!auth.GDRIVE_REFRESH_TOKEN)return
    const token=await new GoogleDrive(auth).getAccessToken()
    const sample=await env.DB.prepare("SELECT id FROM MusicTrack ORDER BY added DESC LIMIT 5").all<{id:string}>()
    let passed=0
    for(const t of sample.results){
     const res=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(t.id)+'?alt=media&supportsAllDrives=true',{headers:{Authorization:'Bearer '+token,Range:'bytes=0-255'}})
     if(res.status===206&&res.headers.get('Content-Length')==='256'&&(await res.arrayBuffer()).byteLength===256)passed++
     else await res.body?.cancel()
    }
    await env.DB.prepare("INSERT OR REPLACE INTO Config VALUES('MusicProbe',?)").bind(JSON.stringify({at,passed,total:sample.results.length})).run()
   }
  })().catch(()=>{}))
 }
 const [raw,type]=musicFiles[path]
 const data=(type==='application/wasm'||type==='image/png')?Uint8Array.from(atob(raw),s=>s.charCodeAt(0)):raw
 return new Response(data,{headers:{'Content-Type':type,'Cache-Control':'no-cache','Referrer-Policy':'strict-origin','X-Content-Type-Options':'nosniff','Content-Security-Policy':(path==='/acoustic-worker.js'?"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'":"default-src 'self'; script-src 'self' ${motionSource}; style-src 'self' 'unsafe-inline'; frame-src https://www.youtube.com; connect-src 'self' https://symples-karaoke.hubsymples.workers.dev wss://symples-karaoke.hubsymples.workers.dev; img-src 'self' https://i.ytimg.com data: blob: https://upload.wikimedia.org https://commons.wikimedia.org https://coverartarchive.org https://archive.org https://*.archive.org; media-src 'self' blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'")}})
})
`
}
