import {chromium,webkit} from 'playwright'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {musicRoutes} from './music/routes.mjs'
const files=JSON.parse(musicRoutes().split('string,string]>=')[1].split('\napp.use')[0])
let vinyl=0
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(!files[path]){res.writeHead(404).end();return}
 if(path==='/vinyl4000.js')vinyl++
 const [body,type]=files[path]
 res.setHeader('Content-Type',type)
 res.end(type==='image/png'?Buffer.from(body,'base64'):body.replace(/boot\(\)\s*$/,''))
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 for(const width of [390,1440]){
  const p=await browser.newPage({viewport:{width,height:844},hasTouch:width===390,serviceWorkers:'block'})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  await p.goto('http://127.0.0.1:'+server.address().port)
  const key=await p.evaluate(async()=>{
   profile={id:'demo',name:'Exemplo'};privateM=false;onlineMode=true;me={owner:true}
   tracks=[{id:'a',artist:'Teste',title:'Faixa',album:'Disco',genre:'Gênero'}]
   byId=new Map(tracks.map(t=>[t.id,t]))
   main.innerHTML='<div class="rail95"><button data-a="likes"><small>0</small></button></div><button data-a="like" data-v="a"></button>'
   paintFavoritesFluid(['a']);paintFavoritesFluid([]);paintFavoritesFluid(['a'])
   window.requestsUI=0
   api=async (_, {action:op})=>{
    if(op!=='summary50')throw Error(op)
    requestsUI++
    return {logs:[{track:'a',seconds:120,firstAt:1}],peak:9,discoveries:1}
   }
   await story60('2025-03')
   return [SymplesUI.version,main.querySelector('small').textContent,main.querySelector('[data-a=like]').getAttribute('aria-pressed')]
  })
  assert.deepEqual(key,['motion-1','1','true'])
  const card=p.locator('.story60 h2')
  for(const title of ['2 min','Teste','Faixa','Disco','09h','1']){
   assert.equal(await card.textContent(),title)
   await p.locator('.story60 [data-replay]').click()
  }
  assert.equal(await p.evaluate(()=>requestsUI),1)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await p.evaluate(()=>year50(2025))
  assert.equal(await p.locator('.replayCovers .cover').count(),1)
  await p.evaluate(()=>{
    const a=main.querySelector('.replayCovers .cover')
    const art=SymplesUI.snapshot(a)
    if(!SymplesUI.light()&&!art)throw Error('Capa ausente')
    for(let i=0;i<8;i++)SymplesUI.land(art,a)
  })
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>!document.querySelector('[data-symples-flight]'))
  assert.deepEqual(await p.evaluate(()=>{
    SymplesUI.play(main,'pop')
    return [SymplesUI.enabled(),document.getAnimations().some(a=>a.id.startsWith('symples-'))]
  }),[false,false])
  await p.emulateMedia({reducedMotion:'no-preference'})
  assert.equal(await p.evaluate(()=>{document.body.classList.add('eco600');return SymplesUI.enabled()}),false)
  assert.deepEqual(errors,[])
  await p.close()
 }
 assert.equal(vinyl,0)
 console.log('PASS Music desktop + mobile, fav, replay, cancellation and economy')
}finally{await browser.close();server.close()}
