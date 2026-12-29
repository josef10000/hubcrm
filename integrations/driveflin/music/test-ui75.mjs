import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true})
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 await page.route('https://music.test/**',r=>r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')+read('../cinema/menu900.css')})
 await page.addScriptTag({content:[read('app.js'),read('../cinema/menu900.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
  profile={id:'test'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:24},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
  current=tracks[0];queue=tracks;pos=0;opts={vinyl:true};playerUI()
 })
 page.setDefaultTimeout(3000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const width of [320,390,768,1366]){
  await page.setViewportSize({width,height:680})
  for(const f of ['more(tracks[0])','edit(tracks[0])','showQueue()','studio75()', "action75('sleeves75')"]){
   await page.evaluate(f)
   await page.waitForTimeout(210)
   const d=page.locator('dialog[open]')
   assert.ok(await d.evaluate(x=>x.scrollWidth<=x.clientWidth+1),width+' '+f)
   await d.evaluate(x=>x.scrollTop=x.scrollHeight)
   if(f.startsWith('more'))assert.ok(await d.evaluate(x=>x.offsetWidth<=260&&!x.matches(':modal')))
   else assert.ok(await d.locator('.close').evaluate(x=>x.getBoundingClientRect().top>=0),f)
   await page.keyboard.press('Escape')
   await page.waitForSelector('dialog[open]',{state:'detached'})
  }
 }
 await page.evaluate('more(tracks[0])')
 await page.click('.actions75 summary')
 await page.click('[data-a=edit]')
 await page.click('[aria-label=Voltar]')
 await page.waitForSelector('.actions75[open]')
 assert.deepEqual(errors,[])
 console.log('PASS panels and back navigation')
}finally{await browser.close()}
