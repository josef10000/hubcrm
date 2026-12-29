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
 await page.evaluate(()=>{
  profile.name="José";$('#who').hidden=false;identity95()
  for(const [n,t] of tracks.entries()){t.duration=175+n;t.album=['O disco de uma noite inteira no Rio de Janeiro','Madrugada','Noites','Entre Sol e Neon'][n%4];t.artist=n%2?'Symples Sessions':'Enrico Caruso'}
  historyM=tracks.slice(0,2).map(t=>({track:t.id}))
  playerUI()
 })
 for(const width of [1280,375,320,768,960,1024,1440,1920]){
 await page.setViewportSize({width,height:width>1300?1000:790})
 await page.evaluate(()=>{navigate('home');document.body.dataset.theme='midnight'})
 assert(await page.evaluate(()=>['.feature50','.feature50 .next152'].every(selector=>{
  const css=getComputedStyle(document.querySelector(selector))
  return css.backgroundImage==='none'&&css.backgroundColor==='rgba(0, 0, 0, 0)'&&css.boxShadow==='none'
 })))
 await page.waitForTimeout(300)
 await page.screenshot({path:'/tmp/h503-'+width+'.png'})
 const failures=await page.evaluate(()=>{
 const errors=[]
 if(document.documentElement.scrollWidth>innerWidth+1)errors.push("overflow")
 const controls=[...document.querySelectorAll('header button,footer button,.feature50 button,.filters503 button')].filter(b=>b.offsetWidth)
 for(const b of controls){
 const r=b.getBoundingClientRect()
 if(r.left< -1||r.right>innerWidth+1)errors.push(b.dataset.a)
 const el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
 if(!b.contains(el))errors.push(b.dataset.a+' covered by '+el?.outerHTML.slice(0,40))
 }
 return errors
 })
 console.log(width,failures)
 assert.deepEqual(failures,[])
 if(width>=1100){
 await page.click("nav .fold95",{timeout:2000})
 await page.waitForSelector("nav .rail95",{timeout:1600})
 await page.evaluate(()=>navigate("home"))
 assert(await page.locator("nav .rail95").isVisible())
 assert(await page.evaluate(()=>document.querySelector("footer").getBoundingClientRect().left>=document.querySelector("nav").getBoundingClientRect().right))
 await page.screenshot({path:"/tmp/expanded"+width+".png"})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.click("nav .fold95")
 assert.equal(await page.locator("nav .rail95").isVisible(),false)
 }
 assert.equal(await page.locator('.quick50>.album600>button[data-a=album30]').count(),4)
 if(width>=960){
 await page.evaluate(()=>{pos=1;playerUI()})
 assert.equal(await page.locator('.next152 [data-a=jump]').first().getAttribute('data-v'),'2')
 await page.click('.next152 [data-a=queue]')
 await page.waitForSelector('dialog.queue75')
 await page.evaluate(()=>{close();pos=0;playerUI()})
 }
 }
}finally{await browser.close()}
