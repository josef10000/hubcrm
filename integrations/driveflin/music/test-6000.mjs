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
 for(const width of [360,1366]){
 await page.setViewportSize({width,height:840})
 const result=await page.evaluate(()=>{
  const now=Date.now()
  likes=['1'];historyM=[{track:'0',at:now,done:true},{track:'1',at:now-45*86400000,done:true},{track:'2',at:now-10*86400000,seconds:3}]
  const ids=k=>smart6000(k).map(t=>t.id)
  navigate('home')
  const data=[ids('back'),ids('again'),ids('fresh').length,find50('mais ouvidas este mês')[0].id,!!main.querySelector('.mix6000'),document.documentElement.scrollWidth<=innerWidth]
  actions6000('preview6000','daily');close()
  recordShop(albumKey50(current))
  actions6000('collection6000','0')
  const f=$('dialog[open] form');f.querySelector('select').value='4';f.requestSubmit()
  data.push(read700('album:'+albumKey50(current)).rating)
  actions6000('cinema6000');data.push(!!$('dialog[open].cinema6000 .right152'));close()
  privateM=true;data.push(ids('back').length,read700('album:'+albumKey50(current)),mixes6000());privateM=false
  return data
 })
 assert.deepEqual(result,[['1'],['2'],237,'0',true,true,'4',true,0,null,''])
 await page.keyboard.press('Control+k')
 assert(await page.locator('#filter').count())
 }
 assert.deepEqual(errors,[])
 console.log('PASS recommendations, private profile, album journal, cinema, shortcut, mobile and desktop')
}finally{await browser.close()}
