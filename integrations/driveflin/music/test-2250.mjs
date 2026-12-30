import {chromium,webkit} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true})
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 await page.route('https://music.test/**',r=>r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')})
await page.evaluate(()=>localStorage.setItem("music-output","native"))
 await page.addScriptTag({content:[read('app.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
  profile={id:'test'};me={owner:true};privateM=false;onlineMode=true
  window.initial2250=null
  tracks=Array.from({length:240},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  window.initial2250=tracks
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
 current=tracks[0];queue=tracks;pos=0;opts={vinyl:false};current.lyrics='[00:00]Primeira linha\n[00:03]Segunda linha\n[00:05]Mais uma linha';playerUI()
 })
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
await page.route('**/cinema/music?action=stream*',r=>r.fulfill({body:Buffer.alloc(100,50),contentType:'audio/mpeg'}))
await page.evaluate(async()=>{
 close()
 profile={id:'test'};privateM=false;onlineMode=true;me={};likes=['0']
 state={'list-test':{name:'Offline',ids:['0']}}
 tracks[0].bytes=100
 await vault(tracks[0])
})
const unlock=async()=>{
 await page.locator('dialog[open] input').first().fill('teste-local-2250')
 await page.locator('dialog[open] [data-a=unlock]').click()
 await page.waitForFunction(()=>!document.querySelector('dialog[open]'),null,{timeout:3500})
}
await unlock()
await page.evaluate(()=>vault())
await unlock()
assert(await page.evaluate(()=>!onlineMode&&state['list-test'].ids[0]==='0'&&likes.includes('0')))
await page.evaluate(async()=>{await offline2250([]);likes=[]})
let sent
await page.route('**/cinema/music',r=>{
 const payload=r.request().postDataJSON()
 if(payload.key==='likes')sent=payload.value
 return r.fulfill({json:{}})
})
await page.evaluate(async()=>{
 profile={id:'test'};me={};privateM=false;onlineMode=true;likes=['0','1']
 await vault(null,null,true)
})
await page.locator('dialog[open] input').first().fill('teste-local-2250')
await page.locator('dialog[open] [data-a=unlock]').click()
await page.waitForFunction(()=>likes.length===1&&!vaultBusy900,null,{timeout:8000})
assert.deepEqual(sent,['1'])
console.log('PASS encrypted offline round trip and merge on profile unlock')
await page.setViewportSize({width:390,height:844})
await page.evaluate(()=>{close();lock1200();localUrls.clear();tracks=window.initial2250;byId=new Map(tracks.map(t=>[t.id,t]));current=tracks[0];queue=tracks;pos=0;playerUI();stage()})
await page.locator('.extras60 summary').click()
await page.getByText('Cabeceira',{exact:true}).click({timeout:2500})
assert(await page.locator('.clock2250').isVisible())
await page.locator('.clock2250').click()
await page.evaluate(()=>{opts.vinyl=true;stage()})
assert(await page.locator('dialog[open] .plinth60').isVisible())
const result=await page.evaluate(async()=>{
 close()
 const store=new Map([['/_index',1]])
 const cache={match:k=>store.get(k)},put=(k,v)=>store.set(k,v),get=k=>store.get(k)
 const files=tracks.slice(0,2).map(t=>({...t,owner500:'test'}))
 state={'list-1':{name:'Lista',ids:['0','1','2']}}
 likes=['0','2']
 await snapshot2250('test',files,put)
 state={};likes=[];onlineMode=false;privateM=true
 await open2250(files,get,put,cache)
 const first=[state['list-1'].ids,likes]
 await offline2250(['1'])
 await open2250(files,get,put,cache)
 const pending=(await saved2250('test',get,cache)).pending
 const second=likes
 await open2250([...files,{owner500:'other'}],get,put,cache)
 return [first,second,pending,offline2250===null]
})
assert.deepEqual(result,[[['0','1'],['0']],['1'],[['0',false],['1',true]],true])
await page.evaluate(async()=>{
 profile={id:'test'};me={};privateM=false;onlineMode=true
 const actions=window.actions2250={}
 const original=navigator.mediaSession.setActionHandler.bind(navigator.mediaSession)
 navigator.mediaSession.setActionHandler=(name,fn)=>{actions[name]=fn;original(name,fn)}
 const bytes=new Uint8Array(80044),view=new DataView(bytes.buffer)
 for(const [at,label] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])bytes.set(new TextEncoder().encode(label),at)
 for(const [at,n] of [[4,80036],[16,16],[24,8000],[28,8000],[40,80000]])view.setUint32(at,n,true)
 for(const [at,n] of [[20,1],[22,1],[32,1],[34,8]])view.setUint16(at,n,true)
 bytes.fill(128,44)
 queue=tracks.slice(0,3)
 for(const t of [queue[0],queue[2]])localUrls.set(t.id,async()=>URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})))
 window.startAudio2500=performance.now()
 await begin(0)
})
await page.waitForFunction(()=>audio.currentTime>.1,null,{timeout:8000}).catch(async err=>{console.error(await page.evaluate(()=>({paused:audio.paused,ready:audio.readyState,error:audio.error?.code,time:audio.currentTime,session:navigator.audioSession?.state,intent:pocket500.intent,notice:document.querySelector('aside').textContent})));throw err})
console.log("Time to first 100ms of audio",await page.evaluate(()=>Math.round(performance.now()-startAudio2500)))
await page.evaluate(()=>{actions2250.seekto({seekTime:4});actions2250.pause();window.dispatchEvent(new Event('online'));restoreOutput()})
assert(await page.evaluate(()=>audio.paused&&!pocket500.intent&&audio.currentTime>=3.9))
await page.evaluate(()=>actions2250.play())
await page.waitForFunction(()=>!audio.paused&&audio.currentTime>4)
await page.context().setOffline(true)
await page.evaluate(()=>{audio.currentTime=audio.duration-.2})
await page.waitForFunction(()=>pos===2&&!audio.paused,null,{timeout:3500})
assert(await page.evaluate(()=>navigator.mediaSession.metadata.title===queue[2].title))
await page.evaluate(()=>actions2250.pause())
console.log('PASS media session, manual pause, seeking and offline queue rescue')
assert.deepEqual(errors,[])
console.log('PASS bedside, vinyl, offline playlists, pending favorites and profile separation')
}finally{await browser.close()}
