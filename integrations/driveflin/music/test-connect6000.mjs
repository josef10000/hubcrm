import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const db=new DatabaseSync(':memory:')
db.exec('create table Config (Key text primary key,Value text)')
const q=(sql,...args)=>({first:k=>db.prepare(sql).get(...args)?.[k],run:()=>({meta:db.prepare(sql).run(...args)})})
const api=read('api.txt')
const handler=Function('return async(action,read,limited,rules,error,user,body,q,device,c,now)=>{'+api.slice(api.indexOf("   if(action==='connect2'"),api.indexOf("   if(action==='handoff50'"))+'}')()
const request=(device,profile,body,limited=false)=>handler('connect2',false,limited,{},(error,status=400)=>({error,status}),profile,body,q,{id:device},{json:x=>x},Date.now())
let drop=false
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 const participants=[]
 for(const [id,width] of [['desktop',1366],['phone',390]]){
  const p=await browser.newPage({viewport:{width,height:860}})
  participants.push(p)
  await p.route('https://music.test/**',async r=>{
   if(r.request().method()==='POST'){
    const x=r.request().postDataJSON()
    if(drop&&x.op==='pulse'){drop=false;return r.abort()}
    const data=x.action==='connect2'?await request(id,x.profile,x):{}
    return r.fulfill({json:data,status:data.status||200})
   }
   return r.fulfill({contentType:'text/html',body:read('index.html').split('<script')[0]+'</body></html>'})
  })
  await p.goto('https://music.test/')
  await p.addStyleTag({content:read('music.css')})
  await p.addScriptTag({content:[read('app.js'),read('experience.js'),read('recognition.js').replace(/boot\(\)\s*$/,'')].join('\n')})
  await p.evaluate(()=>{
   profile={id:'family',name:'Test'};onlineMode=true;me={owner:true};privateM=false
   tracks=queue=Array.from({length:4},(_,i)=>({id:String(i),title:'Teste '+i,artist:'Grupo',duration:180}))
   byId=new Map(tracks.map(t=>[t.id,t]));pos=0;current=tracks[0];opts={volume:.8}
   window.fake={paused:false}
   Object.defineProperty(audio,'paused',{get:()=>fake.paused})
   Object.defineProperty(audio,'currentTime',{value:43,writable:true})
   pause500=()=>{fake.paused=true};resume500=()=>{fake.paused=false}
   begin=n=>{current=queue[n];pos=n}
   playQueue=(items,n,at)=>{window.received=[items.map(t=>t.id),n,at];close()}
  })
 }
 const [host,client]=participants
 await host.evaluate(()=>start2(true,true))
 await host.waitForFunction(()=>link2?.connected)
 const peek=await request('phone','family',{op:'read'})
 assert(!peek.token&&peek.remote)
 assert.equal((await request('phone','other',{op:'read'})).status,404)
 assert.equal((await request('phone','family',{op:'read'},true)).status,403)
 assert.equal((await request('phone','family',{op:'command',session:'stale',kind:'pause'})).status,403)
 await client.evaluate(()=>remote6000())
 await client.waitForSelector('[data-c=pause]')
 async function pulse(){await host.evaluate(async()=>{clearTimeout(link2.timer);await tick2(link2)})}
 async function command(kind){
  if(kind==='volume')await client.locator('.remote6000 input').evaluate(e=>{e.value='.31';e.dispatchEvent(new Event('change',{bubbles:true}))})
  else await client.locator('[data-c='+kind+']').first().evaluate(b=>b.click())
  for(let n=0;n<40;n++){
   if(JSON.parse(db.prepare('SELECT Value FROM Config').get().Value).cmd?.kind===kind)break
   await client.waitForTimeout(50)
  }
  assert.equal(JSON.parse(db.prepare('SELECT Value FROM Config').get().Value).cmd.kind,kind)
  await pulse();await pulse()
  await client.waitForTimeout(1700)
 }
 await command('pause');assert(await host.evaluate(()=>audio.paused))
 await command('play');assert(!await host.evaluate(()=>audio.paused))
 await command('volume');assert.equal(await host.evaluate(()=>opts.volume),.31)
 await command('skip');assert.equal(await host.evaluate(()=>pos),1)
 await command('take');assert(await host.evaluate(()=>audio.paused));assert.deepEqual(await client.evaluate(()=>window.received),[['1','2','3'],0,43])
 drop=true;await pulse();assert.equal(await host.evaluate(()=>link2.errors),1)
 await pulse();assert.equal(await host.evaluate(()=>link2.errors),0)
 await host.evaluate(()=>{profile={id:'other'}});await pulse()
 assert.equal(await host.evaluate(()=>link2),null)
 console.log('PASS isolated HTTP + SQLite · playback simulated · remote control, queue, takeover, session and profile isolation')
}finally{await browser.close();db.close()}
