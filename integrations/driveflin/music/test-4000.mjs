import {musicRoutes} from './routes.mjs'
import {chromium,webkit} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader'],executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:900}})
 const errors=[]; page.on("pageerror",e=>errors.push(e.message) && console.log(e.message,e.stack))
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 const routes=musicRoutes()
 const files=JSON.parse(routes.split('string,string]>=')[1].split('\napp.use')[0])
 const csp=routes.match(/"(default-src 'self'; script-src 'self' 'sha256-[^']+';[^"]+)"/)[1]
 let rooms=0,requests=0
 await page.route('https://music.test/**',r=>{
  const path=new URL(r.request().url()).pathname
  if(path==='/')return r.fulfill({headers:{'Content-Security-Policy':csp},contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'})
  if(path==='/music-room4000.js')rooms++
  if(path==='/vinyl4000.js')requests++
  if(!files[path])return r.abort()
  return r.fulfill({contentType:files[path][1],body:files[path][0].replace(/boot\(\)\s*$/,'')})
 })
 await page.goto('https://music.test/')
 await page.evaluate(()=>localStorage.setItem("music-output","native"))
 await page.addScriptTag({url:'/music.js'})
 await page.evaluate(()=>{
  profile={id:'test'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:240},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
 profile.name='Teste';current=tracks[0];queue=tracks;pos=0;opts={vinyl:true};playerUI()
 })
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))})
 await page.evaluate(()=>{
  Object.defineProperty(navigator,'standalone',{value:true,configurable:true})
  stage()
 })
 await page.waitForTimeout(250)
 assert.equal(requests,0)
 assert.equal(await page.locator('.plinth60').count(),1)
 await page.evaluate(()=>{close();delete navigator.standalone})
 await page.setViewportSize({width:390,height:844})
 await page.evaluate(()=>stage())
 await page.waitForTimeout(200)
 assert.equal(requests,0)
 await page.evaluate(()=>close())
 await page.setViewportSize({width:1440,height:900})
 if(!process.env.WEBKIT_TEST){
  await page.evaluate(()=>stage())
  await page.locator('.real4000 canvas').waitFor({timeout:30000})
  assert.equal(requests,1)
  assert.equal(await page.locator('.stage[open] #line').count(),0)
  if(process.env.SCREENSHOT)await page.screenshot({path:process.env.SCREENSHOT})
  await page.evaluate(()=>{window.firstCanvas=document.querySelector('.real4000 canvas');current=tracks[1];pos=1;stage()})
  await page.waitForTimeout(1450)
  assert(await page.evaluate(()=>firstCanvas===document.querySelector('.real4000 canvas')))
  for(const camera of ['top','film','macro','auto','classic']){
   await page.evaluate(mode=>document.querySelector('dialog.stage[open]').dataset.camera5000=mode,camera)
   if(process.env.SCREENSHOT){await page.waitForTimeout(1500);await page.screenshot({path:'/tmp/view-'+camera+'.png'})}
  }
  await page.setViewportSize({width:800,height:850})
  await page.locator('.real4000').waitFor({state:'detached'})
  await page.setViewportSize({width:1440,height:900})
  await page.locator('.real4000 canvas').waitFor()
  await page.evaluate(()=>document.querySelector('.real4000 canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await page.waitForTimeout(2000)
  await page.locator('.real4000 canvas').waitFor({timeout:7000})
  assert.equal(requests,1)
  await page.evaluate(()=>{current=tracks[0];pos=0})
  await page.evaluate(()=>close())
 }
 assert.equal(rooms,0)
 await page.evaluate(async()=>{
  const original={name:'Teste',symbol:'♪',color:'#123456'}
  localStorage.setItem(journalKey75('identity'),JSON.stringify(original))
  localStorage.setItem(journalKey75('theme403'),JSON.stringify('vinyl'))
  opts.volume=.41;store700('night2250',true);store700('rpm','45')
  const saved=validate4000(backup4000())
  let rejected=false
  try{validate4000({...saved,audio:{volume:99}})}catch{rejected=true}
  if(!rejected)throw Error('unsafe backup')
  preferences4000()
  const d=document.querySelector('dialog[open]')
  d.querySelector('[name=look]').click()
  if(saved75('identity')?.name!=='Teste'||read700('night2250'))throw Error('identity')
  d.querySelector('[name=undo]').click()
  if(saved75('theme403')!=='vinyl'||!read700('night2250'))throw Error('undo')
  close()
  archive4000([tracks[3]])
  if(read700('queues4000')[0].ids.length!==240)throw Error('archive')
  navigate('search');search4000('Aparência')
  if(!document.querySelector('#links4000 [data-a=theme50]'))throw Error('search')
  if(document.querySelector('[data-a=karaoke200],[data-a=k300]'))throw Error('Retired shortcut')
 })
 assert.equal(rooms,0)
 assert(!files['/music-room4000.js'])
 assert(!/karaok/i.test(files['/music.webmanifest'][0]))
 assert(!/symples-karaoke|installRoom300/.test(routes))
 assert.deepEqual(errors,[])
 console.log('PASS lightweight PWA/mobile, preferences, queues, search, retired karaoke'+(process.env.WEBKIT_TEST?'':', WebGL desktop'))
}finally{await browser.close()}
