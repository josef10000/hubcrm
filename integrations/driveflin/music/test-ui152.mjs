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
 current=tracks[0];queue=tracks;pos=0;opts={vinyl:false};current.lyrics='[00:00]Primeira linha\n[00:03]Segunda linha\n[00:05]Mais uma linha';playerUI()
 })
 page.on('pageerror',e=>console.error(e.message))
 for(const width of [1280,375]){
 await page.setViewportSize({width,height:780})
 for(const f of ['close();navigate("home")','stage()','opts.volume=.85;controls()']){
 await page.evaluate(f)
 if(f.startsWith("close")){await page.waitForTimeout(250);assert.ok(await page.evaluate(()=>{const n=document.querySelector("header nav"),r=n.getBoundingClientRect();return (innerWidth>=1100?r.height>r.width:r.width>r.height)&&document.documentElement.scrollWidth<=innerWidth&&(innerWidth>=971?r.top<90:r.bottom>=innerHeight-2)}))}
 await page.waitForTimeout(420)
 console.log(width,f,await page.evaluate(()=>{const d=document.querySelector('dialog[open]')||document.body;return [d.scrollWidth,d.clientWidth,d.scrollHeight,d.clientHeight]}))
 await page.screenshot({path:'/tmp/'+width+f[0]+'.png'})
 if(f==='stage()'){await page.click('.tabs152 button:nth-child(2)',{timeout:1500});assert.ok(await page.isVisible('.queue152'))
 const before=await page.evaluate(()=>queue[1].id)
 await page.click('.queue152 [data-step="1"]',{timeout:1600})
 assert.equal(await page.evaluate(()=>queue[2].id),before)
 if(width<780){
 await page.click('.tabs152 button:nth-child(3)')
 assert.ok(await page.isVisible('.deck60'))
 await page.waitForTimeout(380)
 const art=await page.locator(".deck60 .jacket60 .cover").boundingBox()
 assert.ok(Math.abs(art.width-art.height)<2)
 await page.screenshot({path:'/tmp/cover400.png'})
 assert.ok(await page.evaluate(()=>document.querySelector('dialog').scrollWidth<=innerWidth))
 }}
 }
 }
}finally{await browser.close()}
