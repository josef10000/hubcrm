// Run against the Music shell. No real session, media or library is used.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'
const body=execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','sine=frequency=430:duration=5','-f','mp3','pipe:1'])
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try {
 for(const mode of ['native','studio']){
  const p=await browser.newPage({serviceWorkers:'block'})
  let count=0
  await p.route('**/cinema/**',r=>{
   if(r.request().url().includes('action=stream')){
    if(++count===1)return r.fulfill({status:502})
    return r.fulfill({body,contentType:'audio/mpeg'})
   }
   return r.fulfill({status:401,json:{error:'test'}})
  })
  await p.addInitScript(m=>localStorage.setItem('music-output',m),mode)
  await p.goto(process.env.MUSIC_URL||'http://127.0.0.1:8802/')
  await p.waitForSelector('[data-a=login]')
  await p.evaluate(bytes=>{
   me={owner:false};profile={id:'q',name:'Q'};onlineMode=true
   queue=tracks=[{id:'test',title:'Test',album:'Tone',artist:'Test',ext:'mp3',duration:5,bytes}]
   byId.set('test',tracks[0])
   return begin(0)
  },body.length)
  await p.waitForFunction(()=>audio.currentTime>.25&&!audio.error,null,{timeout:8000})
  assert.equal(count,2)
  console.log(mode,'OK')
  await p.close()
 }
}finally{await browser.close()}
