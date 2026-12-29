import {chromium,webkit} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true})
 const errors=[]; page.on("pageerror",e=>errors.push(e.message))
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 await page.route('https://music.test/**',r=>r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')})
await page.evaluate(()=>localStorage.setItem("music-output","native"))
 await page.addScriptTag({content:[read('app.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
  profile={id:'test'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:240},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
 current=tracks[0];queue=tracks;pos=0;opts={vinyl:false};current.lyrics='[00:00]Teste';playerUI();stage()
 })
 const metrics=await page.evaluate(async()=>{
  await new Promise(r=>setTimeout(r,1200))
  let writes=0,draws=0
  const el=document.querySelector('dialog[open]')
  const observer=new MutationObserver(rows=>writes+=rows.length)
  observer.observe(el,{subtree:true,childList:true,attributes:true,characterData:true})
  const ctx=el.querySelector('.scenery').getContext('2d'),clear=ctx.clearRect.bind(ctx)
  ctx.clearRect=(...a)=>{draws++;return clear(...a)}
  await new Promise(r=>setTimeout(r,2000))
  observer.disconnect()
  return {writes,draws}
 })
 console.log('Paused player, 2s',metrics)
 assert.deepEqual(metrics,{writes:0,draws:0})
 const stats=await page.evaluate(async()=>{
  close()
  const rows=tracks.map(t=>({...t,artwork:'image/png',ref:t.id,valid500:Date.now()+600000}))
  let reads=0,inFlight=0,max=0
  onlineMode=false
  covers2500(rows,async()=>{
   reads++;max=Math.max(max,++inFlight)
   await new Promise(r=>setTimeout(r,5));inFlight--
   return Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),c=>c.charCodeAt(0))
  })
  main.innerHTML=rows.map(t=>'<div style="height:120px">'+cover(t)+'</div>').join('')
  await new Promise(r=>setTimeout(r,600))
  const visible=[...main.querySelectorAll('img[src]')].filter(i=>i.naturalWidth===1).length
  disposeCovers2500()
  return {reads,max,visible,after:main.querySelectorAll('img[src]').length}
 })
 console.log('Offline, 240 covers',stats)
 assert(stats.reads>0&&stats.reads<50&&stats.max<=3&&stats.visible>0&&!stats.after)
 await page.evaluate(()=>{
  onlineMode=true
  const session=new EventTarget()
  Object.defineProperty(navigator,'audioSession',{value:session,configurable:true})
  pocket500.intent=true
  session.state='interrupted';audioState2500()
  if(!interrupted2500)throw Error('Interrupted')
  retry500(serial)
  if(!pocket500.recovering||pocket500.retry)throw Error('Retry during interruption')
  pause500()
  session.state='active';audioState2500()
  restoreOutput()
  if(interrupted2500||!audio.paused||pocket500.intent)throw Error('Manual pause lost')
  low2500=true;refresh2500()
  if(!economical2500()||depth500()!==0)throw Error('Battery')
  sleep60(45);sleep60(0)
  if(sleepEnd60)throw Error('Sleep cancellation')
 })
 assert.deepEqual(errors,[])
 console.log('PASS render, artwork, interruption, pause, low battery and sleep timer')
}finally{await browser.close()}
