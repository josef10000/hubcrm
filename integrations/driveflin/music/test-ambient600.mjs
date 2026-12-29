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
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(3000)
 for(const width of [360,768,1024,1280]){
 await page.setViewportSize({width,height:800})
 await page.evaluate(()=>{close();navigate('home');appearance50()})
 for(const a of ['records','lists','radio','home']){
  const tab=page.locator('header .filters503 [data-a='+a+']')
  await tab.click()
  await page.waitForTimeout(160)
  assert.equal(await tab.getAttribute('aria-current'),'page')
  assert.equal(await page.locator('header .filters503 button:visible').count(),4)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  if(a==='lists')await page.screenshot({path:'/tmp/lists600-'+width+'.png'})
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight))
  await page.waitForTimeout(260)
  await page.locator("header .filters503").evaluate(el=>{const r=el.getBoundingClientRect();if(r.top< -1||r.bottom>innerHeight)throw Error("tabs offscreen")})
  await page.evaluate(()=>window.scrollTo(0,0))
 }
 await page.evaluate(()=>themes600())
 await page.click('[data-a=themeSet50][data-v=studio]')
 assert.equal(await page.getAttribute('body','data-theme'),'studio')
 await page.evaluate(()=>{themes600()})
 await page.click('[data-a=themeSet50][data-v=aurora]')
 await page.evaluate(()=>moments600())
 await page.click('[data-a=save600]')
 assert.equal(await page.locator('[data-a=start600]').count(),1)
 await page.click('[data-a=delete600]')
 await page.keyboard.press('Escape')
 if(width===1280){
  await page.hover('nav .fold95');await page.waitForSelector('nav.peek600')
  await page.hover('.feature50 h1')
  await page.click('[data-a=cycle600]')
  assert.equal(await page.evaluate(()=>repeat),1)
  await page.click('[data-a=mix600]')
  await page.evaluate(()=>{privateM=true;moments600()})
  assert.equal(await page.locator('[data-a=save600]').count(),0)
 }
 console.log('OK navigation and profile',width)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
