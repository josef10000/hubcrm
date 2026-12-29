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
  tracks=Array.from({length:240},(_,i)=>({id:String(i),album:'Disco '+i,artist:'Artista',title:'Faixa '+i,ext:'mp3'}))
  byId=new Map(tracks.map(t=>[t.id,t]))
  document.querySelector('nav').innerHTML=navigation50()
  document.querySelector('nav').hidden=false
 current=tracks[0];queue=tracks;pos=0;opts={vinyl:false};current.lyrics='[00:00]Primeira linha\n[00:03]Segunda linha\n[00:05]Mais uma linha';playerUI()
 })
 page.on('pageerror',e=>console.error(e.message))
const cdp=await page.context().newCDPSession(page)
await cdp.send('WebAuthn.enable')
await cdp.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',ctap2Version:'ctap2_1',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,hasPrf:true,automaticPresenceSimulation:true}})
const result=await page.evaluate(async()=>{
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt'])
 await passkey1200(key)
 const test=new TextEncoder().encode('local fixture'),params={name:'AES-GCM',iv:crypto.getRandomValues(new Uint8Array(12))}
 const data=await crypto.subtle.encrypt(params,key,test)
 const restored=await passkey1200()
 return new TextDecoder().decode(await crypto.subtle.decrypt(params,restored,data))
})
assert.equal(result,'local fixture')
const n=4194304,requests=[]
await page.route('**/cinema/music?action=stream*',r=>{
 const start=Number(r.request().headers().range.split('=')[1].split('-')[0])
 requests.push(start)
 const size=start===0?n:80
 return r.fulfill({status:206,headers:{'Content-Range':'bytes '+start+'-'+(start+size-1)+'/'+(n+80)},body:Buffer.alloc(size)})
})
const count=await page.evaluate(async()=>{
 const map=new Map(),cache={match:k=>map.has(k),delete:k=>map.delete(k)}
 const t={id:'demo',modified:45,bytes:4194384}
 const run=f=>fetch1200(t,k=>map.get(k),(k,v)=>map.set(k,v),cache,f)
 try{await run(()=>!map.size)}catch(e){if(!e.message.includes('pausado'))throw e}
 const {data,clean}=await run(()=>true)
 await clean()
 return [data.byteLength,map.size]
})
assert.deepEqual(count,[n+80,0])
assert.deepEqual(requests,[0,n])
console.log('PASS passkey PRF virtual authenticator, interrupted Range resume')
}finally{await browser.close()}
