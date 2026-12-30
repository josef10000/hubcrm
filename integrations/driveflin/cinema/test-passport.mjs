import { chromium,webkit } from 'playwright'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const sqlite=new DatabaseSync(':memory:')
for(const m of read('api.txt').matchAll(/"(CREATE TABLE IF NOT EXISTS (?:IDPassport|CinemaDevices|CinemaRate|SymplesID|IDDevice|CinemaWatch|PlayLooks|CinemaProfiles)\(.*?\))"/g))sqlite.exec(m[1])
sqlite.exec("CREATE TABLE MusicLog(profile,track,at,seconds);CREATE TABLE MusicTrack(id,title);CREATE TABLE Config(Key,Value);INSERT INTO CinemaProfiles VALUES('a','José',0),('b','Ana',1);INSERT INTO SymplesID VALUES('a','music,play',NULL,NULL,0,0,2,0);INSERT INTO CinemaDevices VALUES('origin','tok','pc',0,9999999999999),('mobile','other','mobile',0,9999999999999),('third','t','t',0,9999999999999);INSERT INTO IDDevice VALUES('origin','a','music'),('mobile','a','play'),('third','b','play')")
const bucket=new Map()
const c={json:x=>x,env:{ID_ART:{put:(k,v)=>bucket.set(k,v),get:k=>bucket.has(k)?{json:()=>JSON.parse(bucket.get(k))}:null,delete:async k=>bucket.delete(k)}}}
const q=(sql,...args)=>({run:async()=>({meta:sqlite.prepare(sql).run(...args)}),first:k=>{const r=sqlite.prepare(sql).get(...args);return k?r?.[k]:r},all:()=>({results:sqlite.prepare(sql).all(...args)})})
const fn=Function('return async(read,op,access,body,member,error,c,q,now,device)=>{'+read('passport.txt').replace(' as any','').replace('d:any','d')+'}')()
const call=(body,id='a',kids=0,member=id==='a'?'a':'')=>fn(false,'passport',{id,kids},body,member,(error,status=400)=>({error,status}),c,q,Date.now(),{id:'origin'})
assert.equal((await call({profile:'b'})).status,403)
assert.equal((await call({profile:'a',task:'save'},'a',1)).status,403)
assert.equal((await call({profile:'a',task:'overview'})).devices.length,2)
for(const target of ['origin','third','mobile'])await call({profile:'a',task:'revoke',target})
assert.deepEqual(sqlite.prepare('SELECT id FROM CinemaDevices ORDER BY id').all().map(x=>x.id),['origin','third'])
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 const errors=[]
 const page=async (music,width)=>{
  const p=await browser.newPage({viewport:{width,height:760}})
  p.setDefaultTimeout(4000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',async r=>{
   if(!r.request().url().endsWith('/passport'))return r.fulfill({contentType:'text/html',body:'<button data-passport>Perfil</button><button id="who"></button>'})
   const json=await call(r.request().postDataJSON());return r.fulfill({json,status:json.status||200})
  })
  await p.goto('http://localhost/')
  await p.addScriptTag({content:"const profile={id:'a',name:'José'},me={owner:true},onlineMode=true,privateM=false;"+(music?'function journalKey75(){}':'')+"async function api(op,body){const r=await fetch('/cinema/'+op,{method:'POST',body:JSON.stringify(body)});const x=await r.json();if(!r.ok)throw Error(x.error);return x}"+read('id.js').replace('export function','function')})
  return p
 }
 const m=await page(true,360),play=await page(false,1280)
 const jpeg=await m.evaluate(()=>{const c=document.createElement('canvas');return c.toDataURL('image/jpeg')})
 sqlite.prepare("INSERT INTO PlayLooks VALUES('a',?,null)").run(jpeg)
 await m.evaluate(()=>localStorage.setItem('music75:a:identity',JSON.stringify({photo:'data:image/jpeg;base64,/9j/AAAA'})))
 await m.click('[data-passport]')
 await m.getByText('Salvar nos dois aplicativos').click()
 await m.getByText(/Escolha a foto do Music/).waitFor()
 await m.locator('.choice').last().click()
 await m.locator('input[type=text]').nth(1).fill('jose_2')
 await m.locator('input[type=file]').last().setInputFiles({name:'art.jpg',mimeType:'image/jpeg',buffer:Buffer.from(jpeg.split(',')[1],'base64')})
 await m.getByText('Usar cor da capa').click()
 await m.getByText('Salvar nos dois aplicativos').click()
 await m.waitForSelector('dialog',{state:'detached'})
 const saved=await call({profile:'a'})
 assert.equal(saved.photo,jpeg);assert(saved.cover);assert.equal(saved.handle,'jose_2')
 assert.equal((await call({...saved,profile:'a',task:'save',revision:''})).status,409)
 assert.equal((await call({...saved,profile:'b',task:'save',revision:''},'b')).status,409)
 await play.click('[data-passport]')
 await play.getByText(/@jose_2/).waitFor()
 await play.getByText('Editar perfil compartilhado').click()
 await play.locator('input[type=text]').first().fill('Novo nome')
 await play.getByText('Salvar nos dois aplicativos').click()
 await play.waitForSelector('dialog',{state:'detached'})
 await m.evaluate(()=>fetchPassport(profile,true))
 assert.equal(await m.locator('#who').innerText(),'Novo nome')
 assert.equal(bucket.size,1)
 assert.equal(JSON.parse(await m.evaluate(()=>localStorage.getItem('music75:a:identity'))).photo,'data:image/jpeg;base64,/9j/AAAA')
 assert.deepEqual(errors,[])
 console.log('PASS Music ↔ Play, legacy conflict, private storage, handle, session, kids, CAS, revoke')
}finally{await browser.close();sqlite.close()}
