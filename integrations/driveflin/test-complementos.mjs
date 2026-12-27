import { chromium, request } from 'playwright'
import assert from 'node:assert/strict'
const baseURL='http://localhost:8802'
if(process.env.CINEMA_DISPOSABLE_DB!=='yes'||!process.env.LOCAL_CINEMA_TEST_PASSWORD)throw Error('D1 descartável obrigatório')
const client=await request.newContext({baseURL,extraHTTPHeaders:{Origin:baseURL,'X-Cinema':'1'}})
async function api(op,data,expect=200){
 const r=await client.fetch('/cinema/'+op,{method:data?'POST':'GET',data})
 const json=await r.json()
 assert.equal(r.status(),expect,op+': '+json.error);return json
}
await api('login',{password:process.env.LOCAL_CINEMA_TEST_PASSWORD})
async function enter(name){
 await api('profile',{name})
 const id=(await api('me')).profiles.find(x=>x.name===name).id
 await api('enter',{profile:id})
 return id
}
const stamp=Date.now().toString().slice(-7),source=await enter('Origem'+stamp)
const list=await api('list',{profile:source,pageSize:100,catalog40:'new'})
assert.ok(list.digest40&&list.unlock40&&list.items.length)
const id=list.items[0].id
await api('personal',{profile:source,item:id,kind:'rating',value:'love'})
await api('wish',{profile:source,title:'Pedido '+stamp})
const saved=await api('personal',{vault25:'export',profile:source})
if(process.env.REQUIRE_SIGNED==='yes')assert.equal(saved.signature?.length,64)
if(process.env.TEST_D1_PATH){
 assert.match(process.env.TEST_D1_PATH,/\.wrangler\/state\/v3\/d1\/miniflare-D1DatabaseObject\/[a-f0-9]+\.sqlite$/)
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(process.env.TEST_D1_PATH)
 db.prepare('DELETE FROM PlayExports WHERE id=?').run(source)
 db.close()
}
const target=await enter('Destino'+stamp)
const restore={...saved,profile:target,vault25:'restore',target40:target}
await api('personal',{...restore,payload:saved.payload.replace('love','like')},400)
await api('personal',{...restore,target40:''},400)
await api('personal',restore)
const read=()=>api('list',{profile:target,pageSize:100})
const result=await read()
assert.ok(result.notes.some(r=>r.value==='love'))
assert.ok(result.wishes.some(r=>r.title==='Pedido '+stamp))
await api('personal',{profile:target,vault25:'undo'})
assert.equal((await read()).notes.length,0)
console.log('Importação, adulteração, troca de perfil, pedidos e desfazer OK')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try{
 const p=await browser.newPage({storageState:await client.storageState(),viewport:{width:1060,height:720}})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/cinema/weather',r=>r.fulfill({json:{}}))
 await p.goto(baseURL)
 await p.waitForSelector('.hero',{timeout:6500})
 await p.waitForFunction(async()=>!!(await (await caches.open('catalog-40')).keys()).length)
 const result=await p.evaluate(async()=>{
 const req={profile:profile.id,pageSize:100}
 const a=await catalogPage40(req)
 const cache=await caches.open('catalog-40'),[key]=await cache.keys(),hit=await cache.match(key)
 await cache.put(key,new Response('alterado',{headers:hit.headers}))
 const b=await catalogPage40(req)
 return [a.same40,a.items[0].id,b.items[0].id,!!b.same40]
 })
 assert.deepEqual(result,[true,id,id,false])
 if(process.env.SAMPLE_WEBM){
  await p.route('**/cinema/video?**',route=>route.fulfill({path:process.env.SAMPLE_WEBM,contentType:'video/webm'}))
  await p.evaluate(id=>detail(id),id)
  await p.locator('[data-action=prelude40]').click()
  await p.locator('dialog.premiere40').waitFor()
  if(process.env.SCREEN40)await p.screenshot({path:process.env.SCREEN40})
  await p.locator('.credits40 button.hot').click()
  await p.waitForFunction(()=>document.querySelector('video')?.currentTime>0.4,null,{timeout:5000})
  await p.locator('video').evaluate(v=>v.pause())
  assert.match(await p.locator('.pause40').innerText(),/Termina/)
  console.log('Pré-sessão, vídeo e pausa OK')
 }
 assert.deepEqual(errors,[])
 console.log('Cache autorizado e recuperação após corrupção OK')
}finally{await browser.close();await client.dispose()}
