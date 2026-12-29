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
}finally{await mf.dispose()}
