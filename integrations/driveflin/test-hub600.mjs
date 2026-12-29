// Run from a prepared standalone Worker directory with Miniflare installed.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import gateway from './fallback/access.mjs'
const {Miniflare,Response:Reply}=createRequire(resolve('package.json'))('miniflare')
const mf=new Miniflare({modules:true,scriptPath:resolve(process.argv[2]),compatibilityDate:'2024-04-05',d1Databases:['DB'],bindings:{ADMIN_PASSWORD:'fake-standalone-test-only',GDRIVE_CLIENT_ID:'demo',GDRIVE_CLIENT_SECRET:'demo',GDRIVE_REFRESH_TOKEN:'demo'},outboundService:async r=>{
 const url=new URL(r.url)
 if(url.pathname.includes('system_handler')){
  const token=r.headers.get('authorization')
  if(token==='Bearer redirect')return new Reply('',{status:302,headers:{Location:'https://example.invalid'}})
  if(token==='Bearer outage')return new Reply('',{status:503})
  if(token==='Bearer expired')return new Reply('',{status:401})
  if(token!=='Bearer demo-owner')return new Reply('',{status:403})
  return Reply.json({mediaOwner:true})
 }
 if(["nw30.seedr.cc","de23.seedr.cc"].includes(url.hostname)){
  const n=r.headers.get('Range')==="bytes=0-15"?16:1024
  const bytes=new Uint8Array(n)
  if(url.pathname.endsWith(".srt"))bytes.fill(49);else bytes.set([26,69,223,163])
  return new Reply(bytes,{status:206,headers:{"content-length":String(n),"content-range":"bytes 0-"+(n-1)+"/1024",etag:'"stable"'}})
 }
 if(url.hostname==='oauth2.googleapis.com')return Reply.json({access_token:'demo',expires_in:3600})
 if(url.pathname.includes('about'))return Reply.json({storageQuota:{limit:'900',usage:'450'}})
 return new Reply('',{status:404})
}})
try{
 const env={SERVICE:{fetch:(url,init)=>mf.dispatchFetch(url,{...init,duplex:'half'})}}
 async function read(token,kind){
 const url='https://example.invalid/central/cinema/'+(kind?'music':'manage?summary=1')
 const r=await gateway.fetch(new Request(url,{method:kind?'POST':'GET',headers:{'Content-Type':'application/json','Origin':'https://hubsymples-central.vercel.app','X-Cinema':'1','X-Hub-Token':token},body:kind?JSON.stringify({action:'page150',kind}):undefined}),env)
 const text=await r.text()
 console.log(kind||'overview',r.status,text.slice(0,85))
 return {status:r.status,data:JSON.parse(text)}
 }
 for(const [token,code] of [['expired',401],['guest',403],['outage',503],['redirect',503],['demo-owner',200]])assert.equal((await read(token)).status,code)
 assert.equal((await read('demo-owner')).data.storage.usage,'450')
 for(const kind of ['music','play']){const response=await read('demo-owner',kind);assert.equal(response.status,200);assert(Array.isArray(response.data[kind==='music'?'tracks':'rows']))}
 const db=await mf.getD1Database('DB')
 await db.prepare("INSERT INTO Libraries(Id,Name,FolderId,CollectionType) VALUES('movie','Cinema','folder','movies')").run()
 const link="https://nw30.seedr.cc/ff_get/1/2/Test.mkv?st=demo&e=2099999999"
 async function testSeed(opts={},token='demo-owner'){
 return gateway.fetch(new Request("https://example.invalid/central/cinema/music",{method:"POST",headers:{'Content-Type':'application/json',Origin:'https://hubsymples-central.vercel.app','X-Cinema':'1','X-Hub-Token':token},body:JSON.stringify({action:'seedReader',probe:true,start:0,link,...opts})}),env)
 }
 assert.equal((await testSeed({},'guest')).status,403)
 for(const bad of [link.replace('nw30.seedr.cc','localhost'),link.replace('https:','http:'),link.replace('nw30','fake'),link.replace('2099999999','1000000000')])assert.equal((await testSeed({link:bad})).status,400)
 const r=await testSeed()
 const info=await r.json()
 assert.equal(r.status,200,JSON.stringify(info))
 assert.equal(info.folder,'folder')
 const de=link.replace("nw30","de23")
 assert.equal((await testSeed({link:de})).status,200)
 assert.equal((await testSeed({link:de.replace('.mkv','.srt')})).status,200)
 assert.equal((await testSeed({link:de.replace("seedr.cc","seedr.cc.invalid")})).status,400)
 assert.equal(info.size,1024)
 const part=await testSeed({probe:false,size:1024,etag:info.etag})
 assert.equal((await part.arrayBuffer()).byteLength,1024)
 assert.equal((await testSeed({probe:false,size:1024,etag:'wrong'})).status,502)
 console.log("Seedr: autenticação, validação, leitura e consistência OK")
}finally{await mf.dispose()}
