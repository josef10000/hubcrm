import {chromium,webkit} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
for(const mode of ['native','studio']){
 const page=await browser.newPage({viewport:{width:375,height:810}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
 const wav=Buffer.alloc(64044)
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16)
 wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28)
 wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40)
 await page.route('https://music.test/**',r=>r.request().url().includes('action=stream')?r.fulfill({body:wav,contentType:'audio/wav'}):r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'}))
 await page.goto('https://music.test/')
 await page.addStyleTag({content:read('music.css')})
 await page.evaluate(m=>localStorage.setItem('music-output',m),mode)
 await page.addScriptTag({content:[read('app.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
 await page.evaluate(()=>{
 profile={id:'test'};me={owner:false};privateM=false
 queue=tracks=[1,2,3].map(n=>({id:String(n),title:'Teste '+n,ext:'wav',bytes:64044,duration:4}))
 byId=new Map(tracks.map(t=>[t.id,t]));opts={fade:1}
 controls()
 document.querySelector('#saveMusic').click()
 if(depth500()!==0)throw Error('economia')
 document.querySelector('#saveMusic').click()
 close()
 window.log=[]
 for(const d of decks)for(const name of ['playing','ended'])d.addEventListener(name,()=>window.log.push([name,performance.now()]))
 begin(0)
 })
 try{
 await page.waitForFunction(()=>hot60.has('2'),null,{timeout:3200})
 if(mode==='native')await page.evaluate(()=>Object.defineProperty(document,'hidden',{value:true,configurable:true}))
 await page.waitForFunction(()=>pos===1&&!audio.paused&&audio.currentTime>0,null,{timeout:5500})
 const state=await page.evaluate(()=>[audio.src.startsWith('blob:'),decks.filter(d=>!d.paused).length,window.log])
 console.log(mode,state)
 assert.equal(state[0],true);assert.equal(state[1],mode==='native'?1:2)
 await page.evaluate(()=>pause500())
 assert.equal(await page.evaluate(()=>decks.every(d=>d.paused)),true)
 await page.evaluate(()=>{
 Object.defineProperty(document,'hidden',{value:false,configurable:true})
 localUrls.set('3',async()=>URL.createObjectURL(hot60.get('2')))
 resume500()
 })
 await page.waitForFunction(()=>standbyTrack?.song.id==='3',null,{timeout:2500})
 await page.evaluate(()=>{queue.pop();changed5000()})
 assert.equal(await page.evaluate(()=>!!standbyTrack),false)
 await page.evaluate(()=>{pause500();release500()})
 assert.deepEqual(errors,[])
 }finally{console.log(errors);await page.close()}
}
}finally{await browser.close()}
