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
  profile.name='Perfil';current=tracks[0];queue=tracks;pos=0;opts={vinyl:false};current.lyrics='[00:00]Teste';playerUI()
 })
 for(const width of [390,1366]){
 await page.setViewportSize({width,height:840})
 const data=await page.evaluate(async()=>{
  const count=e=>[...e.querySelectorAll('button,summary')].filter(b=>b.getClientRects().length).length
  navigate('profile95')
  const profileCount=count(main),overflow=document.documentElement.scrollWidth-innerWidth
  if(!main.querySelector('[data-symples=admin]'))throw Error('admin')
  studio75();close();stage()
  const box=document.querySelector('.stage[open] .extras60')
  box.open=true
  const buttons=count(box)
  box.querySelector('[aria-expanded=false]:last-of-type')?.click()
  if(box.querySelector('.advanced3000').hidden)throw Error('advanced')
  close()
  themes600()
  const night=document.querySelector('[open] [name=night]')
  night.value='black';night.onchange()
  if(!document.body.classList.contains('night2250'))throw Error('night')
  night.value='off';night.onchange();close()
  timer3000()
  document.querySelector('dialog[open] form').requestSubmit()
  const end=sleepEnd60
  onlineMode=false;controls();await act('apply')
  if(!end||end!==sleepEnd60)throw Error('timer reset')
  sleep60(0);onlineMode=true
  navigate('storage95')
  if(!main.querySelector('#cap900')?.onchange)throw Error('cap')
  navigate('home')
  navigate('lists');actions700('mode700','vinyl');if(!main.querySelector('.vinyl700'))throw Error('vinyl');navigate('home')
  libraryReport2000();close()
  const groups=duplicates3000([100,101,200,0].map((duration,i)=>({title:i?'Valsa!':'Válsa',artist:'Grupo',duration}))).map(a=>a.length)
  me.owner=false;navigate('profile95')
  if(main.querySelector('[data-symples=admin]'))throw Error('guest admin')
  me.owner=true
  return {profileCount,buttons,overflow,groups}
 })
 console.log(width,data)
 assert.deepEqual(data.groups,[2,2])
 assert.ok(data.profileCount<=16&&data.profileCount>8&&data.buttons<=9&&data.buttons>4&&data.overflow<=0)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
