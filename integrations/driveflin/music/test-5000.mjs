import {chromium,webkit} from 'playwright'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {musicRoutes} from './routes.mjs'
const files=JSON.parse(musicRoutes().split('string,string]>=')[1].split('\napp.use')[0])
let vinyl=0
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(!files[path]){res.writeHead(404).end();return}
 if(path==='/vinyl4000.js')vinyl++
 const [body,type]=files[path]
 res.setHeader('Content-Type',type)
 res.end(type==='image/png'?Buffer.from(body,'base64'):body.replace(/boot\(\)\s*$/,''))
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
 await p.goto('http://127.0.0.1:'+server.address().port)
 await p.evaluate(async()=>{
  await navigator.serviceWorker.register('/music-sw.js')
  await navigator.serviceWorker.ready
 })
 await p.waitForFunction(()=>navigator.serviceWorker.controller)
 const init=()=>{profile={id:'demo',name:'Exemplo'};privateM=false;onlineMode=true;me={owner:true}
  queue=tracks=Array.from({length:10000},(_,i)=>({id:String(i).padStart(32,'0'),artist:'Artista',album:'Disco',title:'Faixa '+i}))
  byId=new Map(tracks.map(t=>[t.id,t]));pos=502;current=queue[pos]}
 await p.evaluate(init)
 await p.evaluate(()=>remember75())
 await p.waitForFunction(()=>saved75('queue')?.ref)
 const metrics=await p.evaluate(async()=>{
  let writes=0,bytes=0
  const put=IDBObjectStore.prototype.put,set=Storage.prototype.setItem
  IDBObjectStore.prototype.put=function(...args){writes++;return put.apply(this,args)}
  Storage.prototype.setItem=function(k,v){if(k===journalKey75('queue'))bytes+=v.length;return set.call(this,k,v)}
  for(let i=0;i<10;i++)remember75()
  const old=saved75('queue').ref
  ;[queue[0],queue[1]]=[queue[1],queue[0]];changed5000()
  return {writes,bytes,old}
 })
 console.log(metrics)
 assert.equal(metrics.writes,0);assert(metrics.bytes<2000)
 await p.waitForFunction(old=>saved75('queue').ref!==old,metrics.old)
 assert.equal(vinyl,0)
 await p.evaluate(()=>fetch('/vinyl4000.js?v=5000').then(r=>r.text()))
 assert.equal(vinyl,1)
 await p.context().setOffline(true)
 await p.reload()
 await p.evaluate(init)
 assert.deepEqual(await p.evaluate(async()=>{
  const ids=await loadOrder5000('queue',saved75('queue'))
  const r=await fetch('/vinyl4000.js?v=5000')
  const legacy=validate4000({identity:{name:'Teste'},layout:[],appearance:'classic'})
  localStorage.setItem(journalKey75('shift:abc'),'1.25')
  return [ids.length,Number(ids[0]),saved75('queue').pos,(await r.text()).includes('StudioThree5000'),legacy.values.theme403,validate4000(backup4000()).shifts]
 }),[10000,1,502,true,'classic',[['abc',1.25]]])
 assert.equal(vinyl,1)
 console.log('PASS offline restore, on-demand renderer cache, old backup, offsets')
}finally{await browser.close();server.close()}
