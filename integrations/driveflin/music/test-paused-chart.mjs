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
 current=tracks[0];queue=tracks;pos=0;opts={vinyl:false};current.lyrics='[00:00]Teste';playerUI()
 })
 const feed={updated:new Date().toUTCString(),items:[{id:'1',name:'Teste',artistName:'Artista',url:'https://music.apple.com/br/'}]}
 await page.route('**/music.js?chartBR=1',r=>r.fulfill({json:{updated:feed.updated,items:feed.items}}))
 const state=await page.evaluate(()=>{
  if(!navigator.mediaSession)return 'unsupported'
  syncMedia(true)
  navigator.mediaSession.metadata=null
  dispatchEvent(new Event('pagehide'))
  const title=navigator.mediaSession.metadata?.title
  dispatchEvent(new Event('pageshow'))
  return [title,navigator.mediaSession.playbackState,audio.paused]
 })
 console.log(state)
 if(state!=='unsupported')assert.deepEqual(state,['Faixa 0','paused',true])
 await page.evaluate(()=>{navigate('search','')})
 await page.getByText('Em alta · Brasil',{exact:true}).click({timeout:5500})
 await page.locator('#brSongs button').first().click({timeout:5500})
 await page.locator('#brSaved').click()
 assert.equal(await page.locator('#brSongs a').count(),1)
 await page.locator('#brSongs button').first().click()
 assert.equal(await page.locator('#brSongs a').count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS chart')
}finally{await browser.close()}
