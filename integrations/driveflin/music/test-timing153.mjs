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
 await page.addScriptTag({content:[read('app.js').replace('const lyricsEnabled=false','const lyricsEnabled=true'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
  profile={id:'test'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:24},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
 current=tracks[0];queue=tracks;pos=0;opts={vinyl:false}
 lyrics151=async()=>({words:'[00:01]Um\n[00:03]Dois',kind:'synced'})
 persist=async()=>{}
 Object.defineProperty(audio,'currentTime',{value:3.005,writable:true})
 playerUI()
 })
 page.setDefaultTimeout(2500)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const width of [1366,390]){
 await page.setViewportSize({width,height:800})
 await page.evaluate(()=>{opts.vinyl=false;stage()})
 await page.waitForSelector('.verses151 [aria-current]')
 assert.equal(await page.innerText('.verses151 [aria-current]'),'Dois')
 await page.click('.options6500 summary')
 await page.click('.sync600 summary')
 await page.click('[aria-label="Atrasar letra"]')
 await page.waitForFunction(()=>document.querySelector('.verses151 [aria-current]')?.textContent==='Um')
 await page.click('[aria-label="Adiantar letra"]')
 await page.waitForFunction(()=>document.querySelector('.verses151 [aria-current]')?.textContent==='Dois')
 await page.click('.options6500 summary')
 await page.click('dialog[open] [data-a=vinyl]')
 await page.waitForSelector('dialog.vinyl[open]')
 assert.equal(await page.locator('dialog[open] :is(#line,.libretto151,[data-a=words95],[data-a=font50])').count(),0)
 await page.evaluate(()=>{current=tracks[1];stage()})
 assert.equal(await page.locator('dialog[open] .libretto151').count(),0)
 await page.click('dialog[open] [data-a=vinyl]')
 await page.waitForSelector('.verses151 [aria-current]')
 }
 assert.deepEqual(errors,[])
 console.log('PASS advance, fine adjustment, Vinyl, return to lyrics')
}finally{await browser.close()}
