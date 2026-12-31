import {chromium,webkit} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:1440,height:940}})
 const errors=[]; page.on("pageerror",e=>errors.push(e.stack))
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 await page.route('https://music.test/**',r=>r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')})
await page.evaluate(()=>localStorage.setItem("music-output","native"))
 await page.addScriptTag({content:[read('app.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
  profile={id:'test',name:'José'};me={owner:true};privateM=false;onlineMode=true
  tracks=Array.from({length:12},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,duration:212,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
 current=tracks[0];queue=tracks;historyM=tracks.slice(4,7).map(t=>({track:t.id,at:Date.now()}));pos=0;opts={vinyl:false};current.lyrics='[00:00]Teste';playerUI()
 })
await page.evaluate(()=>{
 tracks=tracks.slice(0,3);queue=tracks;historyM=tracks.map(t=>({track:t.id}));opts.vinyl=true
 navigate('home');playerUI()
})
assert.equal(await page.locator('.quick50 .album600').count(),3)
assert.equal(await page.locator('#transport [title=Letras]').count(),0)
await page.evaluate(()=>stage(true))
assert(await page.locator('dialog.room152.art400').isVisible())
assert.equal(await page.locator('dialog[open] :is(.libretto151,#line,[data-a=words95])').count(),0)
await page.getByRole('button',{name:'A seguir',exact:true}).first().click({timeout:3000})
assert(await page.locator('.queue152').isVisible())
assert(await page.evaluate(()=>opts.vinyl))
await page.evaluate(()=>close())
await page.locator('#transport [data-a=connect50]').click({timeout:3000})
assert.match(await page.locator('dialog[open] h2').first().textContent({timeout:2000}),/Connect/)
assert.deepEqual(errors,[])
}finally{await browser.close()}
