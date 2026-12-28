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
  document.querySelector('#now').textContent='Tocando agora'
 })
 let count=0
 for(const width of [320,390,650,720,750,844,1099,1100,1253,1366,1920,2560]){
  await page.setViewportSize({width,height:width>750?380:530})
  for(const view of ['all','records','home'])for(const playing of [true,false]){
   const gap=await page.evaluate(async({view,playing})=>{
    navigate(view)
    const nav=document.querySelector('nav'),footer=document.querySelector('footer')
    footer.hidden=!playing
    await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
    scrollTo({top:document.body.scrollHeight,behavior:'instant'})
    const main=document.querySelector('main')
    if(scrollY===0)return null
    const top=playing?footer.getBoundingClientRect().top:getComputedStyle(nav).position==='fixed'&&innerWidth<1100?nav.getBoundingClientRect().top:innerHeight
    return Math.round(top-main.lastElementChild.getBoundingClientRect().bottom)
   },{view,playing})
   if(gap!==null){assert.ok(gap>=0&&gap<=36,JSON.stringify({width,view,playing,gap}));count++}
  }
 }
 assert.ok(count>=12)
 console.log('PASS',count,'scroll endpoints')
}finally{await browser.close()}
