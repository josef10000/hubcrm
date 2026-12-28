import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 const files={known:process.env.REFERENCE_MP3,unknown:process.env.UNKNOWN_MP3,other:process.env.OTHER_MP3}
 let sent=0
 await page.route('**/cinema/music**',r=>{
  const req=r.request()
  if(req.method()==='POST'){
   const body=req.postDataJSON()
   if(body.action==='acoustic')sent++
   return r.fulfill({json:body.data||{}})
  }
  const id=new URL(req.url()).searchParams.get('id')
  return r.fulfill({body:readFileSync(files[id]),contentType:'audio/mpeg'})
 })
 await page.goto('http://127.0.0.1:8802/')
 const result=await page.evaluate(async()=>{
  profile={id:'home'};me={owner:true};privateM=false;external51=false
  const known={id:'known',title:'Vesti la giubba',artist:'Enrico Caruso',album:'Pagliacci'}
  const unknown={id:'unknown',bytes:4000000,title:'audio123',artist:'',album:''}
  const other={id:'other',bytes:3000000,title:'audio456'}
  tracks=[known,unknown,other];byId=new Map(tracks.map(t=>[t.id,t]))
  const a=await signature51(known)
  const hit=await inspect51(unknown)
  const miss=await inspect51(other)
  const clean=parseName51({title:'Enrico Caruso – Vesti la giubba (Official Music Video) [HD]'})
  const input={...clean,duration:194}
  const r={...clean,length:194000,score:100}
  return {source:hit.best?.source,score:hit.best?.confidence,title:unknown.title,apply:hit.apply,miss:miss.apply,other:similarity51(a.raw,signatures51.get('other').raw),clean,scoreName:score51(input,r),wrong:score51(input,{...r,artist:'Outro'}),ambiguous:choose51([{confidence:96,release:'a'},{confidence:96,release:'b'}]).confidence,fp:a.compressed.length}
 })
 console.log(result)
 assert.equal(result.apply,true);assert.equal(result.miss,false);assert.equal(result.title,'Vesti la giubba')
 assert.equal(result.clean.title,'Vesti la giubba');assert.equal(result.clean.artist,'Enrico Caruso')
 assert.ok(result.wrong<75&&result.scoreName>=95&&result.ambiguous<95)
 assert.equal(sent,0)
}finally{await browser.close()}
