import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({isMobile:false,hasTouch:false})
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 await page.route('https://music.test/**',r=>r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')})
 await page.addScriptTag({content:[read('app.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
  profile={id:'test'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:240},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
 current=tracks[0];queue=tracks;pos=0;opts={vinyl:false};current.lyrics='[00:00]Primeira linha\n[00:03]Segunda linha\n[00:05]Mais uma linha';playerUI()
 })
 page.on('pageerror',e=>console.error(e.message))
await page.setViewportSize({width:390,height:844})
await page.evaluate(()=>navigate("all"))
for(let i=0;i<2;i++)await page.click('[data-a=nextPage]')
await page.locator('#songs .song').nth(149).scrollIntoViewIfNeeded()
console.log('before',await page.locator('#songs .song').count())
await page.evaluate(async()=>{await act('search','',document.querySelector('nav [data-a=search]'));await act('all','',document.querySelector('nav [data-a=all]'))})
console.log('after',await page.locator('#songs .song').count())
assert.equal(await page.locator('#songs .song').count(),180)
assert(await page.evaluate(()=>document.querySelector('[data-track="149"]').getBoundingClientRect().top<innerHeight))
await page.evaluate(()=>{
 tracks=Array.from({length:10000},(_,i)=>({id:String(i),title:'Faixa '+i,artist:'José',album:'Piano'}))
 byId=new Map(tracks.map(t=>[t.id,t]));navigate('all')
 scrollTo(0,5000*72);window1200()
})
const id=await page.evaluate(()=>anchor1200().anchor)
assert(Number(id)>4900)
await page.evaluate(async()=>{
 await act('search','',document.querySelector('nav [data-a=search]'))
 tracks.unshift({id:'new',title:'Nova'})
 await act('all','',document.querySelector('nav [data-a=all]'))
})
assert.equal(await page.evaluate(()=>anchor1200().anchor),id)
assert(await page.locator('#songs .song').count()<=84)
console.log('PASS 10k anchor',id,await page.evaluate(()=>{find50('jose');const t=performance.now();find50('piano');return performance.now()-t}))
}finally{await browser.close()}
