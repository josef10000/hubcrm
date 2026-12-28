import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true})
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 await page.route('https://music.test/**',r=>r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')})
 await page.addScriptTag({content:[read('app.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
  profile={id:'test'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:24},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
  current=tracks[0];queue=tracks;pos=0;opts={vinyl:true};playerUI();stage()
 })
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const [width,height] of [[390,844],[320,568],[1366,800]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(180)
  assert.ok(await page.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
  if(process.env.SCREEN)await page.screenshot({path:'/tmp/vinyl'+width+'.png'})
 }
 if(process.env.SAMPLE_MP3){
  await page.route('**/cinema/music**',r=>r.request().method()==='GET'?r.fulfill({path:process.env.SAMPLE_MP3,contentType:'audio/mpeg'}):r.fulfill({json:{}}))
  await page.evaluate(()=>{me.owner=false;localUrls.set('0',async()=>URL.createObjectURL(await (await fetch('/cinema/music?action=stream')).blob()));begin(0)})
  await page.waitForSelector('.stage.spinning60',{timeout:4500})
  await page.waitForFunction(()=>audio.duration>65,null,{timeout:3000})
  await page.evaluate(()=>{seekMedia(60);audio.pause()})
  await page.waitForSelector('.stage:not(.spinning60)',{timeout:2500})
  assert.ok(await page.locator('.seek60').evaluate(el=>+el.value>=59))
  await page.click('dialog [data-a=next]')
  await page.waitForSelector('.stage.spinning60',{timeout:4500})
  assert.equal(await page.innerText('dialog h2'),'Faixa 1')
 }
 assert.deepEqual(errors,[])
 console.log('PASS vinyl')
}finally{await browser.close()}
