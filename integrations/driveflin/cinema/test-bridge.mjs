const {default:w}=await import(process.env.BRIDGE_WORKER)
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
const db=new DatabaseSync(':memory:'),objects=new Map()
const DB={prepare(sql){return {bind(...args){this.args=args;return this},first(key){const row=db.prepare(sql).get(...this.args||[]);return key?row?.[key]:row},all(){return {results:db.prepare(sql).all(...this.args||[])}},async run(){try{return {meta:db.prepare(sql).run(...this.args||[])}}catch(e){throw e}}}},batch:qs=>Promise.all(qs.map(q=>q.run()))}
const env={ADMIN_PASSWORD:crypto.randomUUID(),DB,ID_ART:{get:k=>({json:()=>JSON.parse(objects.get(k))}),put:(k,v)=>objects.set(k,v),delete:async k=>objects.delete(k)}}
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {readFileSync} from 'node:fs'
const hash=s=>createHash('sha256').update(s).digest('hex')
const origin=app=>'https://'+app+'.hubsymples.com.br'
async function call(app,op,body,token=''){
 const host=origin(app)
 return w.fetch(new Request(host+'/cinema/'+op,{method:body?'POST':'GET',headers:{Origin:host,'X-Cinema':'1','Content-Type':'application/json',Cookie:'__Host-play='+token},body:JSON.stringify(body)}),env,{waitUntil(){}})
}
assert.equal((await call('music','me')).status,401)
db.exec("INSERT INTO CinemaProfiles VALUES('test','Tester',0);INSERT INTO CinemaAccess VALUES('pc','test',9999999999999)")
db.prepare("INSERT INTO CinemaDevices VALUES('pc',?,'desktop',0,9999999999999)").run(hash('mock'))
const verifier='c'.repeat(64),issue={task:'issue',challenge:hash(verifier)}
const {secret}=await (await call('music','bridge',issue,'mock')).json()
assert(secret)
const redeem={task:'redeem',secret,verifier}
assert.equal((await call('music','bridge',redeem)).status,403)
assert.equal((await call('filmes','bridge',{...redeem,verifier:'e'.repeat(64)})).status,403)
const success=await call('filmes','bridge',redeem)
assert.equal(success.status,200)
const token=success.headers.get('set-cookie').split(';')[0].split('=')[1]
assert.equal((await call('filmes','bridge',redeem)).status,403)
assert.equal((await call('music','me',undefined,token)).status,401)
assert.equal((await (await call('filmes','me',undefined,token)).json()).active,'test')
db.exec("INSERT INTO SymplesID VALUES('member_1','music',NULL,NULL,0,9999999999999,1,0);INSERT INTO IDDevice VALUES('sid_1','member_1','music')")
db.prepare("INSERT INTO CinemaDevices VALUES('sid_1',?,'member',0,9999999999999)").run(hash('limited'))
assert.equal((await call('music','bridge',issue,'limited')).status,403)
db.exec("UPDATE SymplesID SET apps='music,play'")
const key=await (await call('music','bridge',issue,'limited')).json()
const member=await call('filmes','bridge',{...redeem,secret:key.secret})
assert.equal(member.status,200)
const linked=member.headers.get('set-cookie').split(';')[0].split('=')[1]
assert.equal((await call('filmes','me',undefined,linked)).status,200)
db.exec("UPDATE SymplesID SET disabled=1")
assert.equal((await call('filmes','me',undefined,linked)).status,401)
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 for(const app of ['music','filmes']){
  const target=app==='music'?'filmes':'music'
  const page=await browser.newPage()
  await page.context().addCookies([{url:origin(app),name:'__Host-play',value:'mock',secure:true,httpOnly:true,sameSite:'Lax'}])
  await page.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url()),scope=u.hostname.split('.')[0]
   if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<script src="/client.js"></script>'})
   if(u.pathname==='/client.js')return r.fulfill({contentType:'text/javascript',body:readFileSync(new URL('id.js',import.meta.url),'utf8').replace('export function','function')+'\n;(async()=>{if(await bridgeArrival())return;const me=await fetch("/cinema/me");if(me.status===401&&await bridgeStart())return;document.title=String((await me.json()).active)})()'})
   if(!u.pathname.startsWith('/cinema/'))return r.abort()
   const cookie=(await page.context().cookies(req.url())).find(c=>c.name==="__Host-play")?.value||""
   const res=await call(scope,u.pathname.slice(8),req.postDataJSON()||undefined,cookie)
   await r.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()})
  })
  await page.goto(origin(target),{waitUntil:'commit'})
  await page.waitForFunction(()=>document.title==='test',null,{timeout:7500})
  assert.equal(page.url(),origin(target)+'/')
  await page.close()
 }
 const alias=db.prepare("SELECT count(*) n FROM IDLinked WHERE device='pc'").get()
 assert.equal(alias.n,1)
 await call('music','exit',{},'mock')
 assert.equal((await call('filmes','me',undefined,token)).status,401)
 console.log('PASS two origins, challenge, replay, scope and revocation')
}finally{await browser.close()}
