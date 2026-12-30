import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {readFileSync} from 'node:fs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const browser=process.env.WEBKIT_TEST?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 for(const music of [true,false]){
 const page=await browser.newPage({viewport:{width:390,height:810},serviceWorkers:'block'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const dir=music?'music/':'cinema/'
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:read(dir+'index.html').replace(/<script[^>]*>[\s\S]*?<\/script>/g,'')}))
 await page.goto('https://local.test/')
 const files=music?['app','experience','recognition']:['client','cinema6','studio','premiere','club','sessions','play900','menu900','sound930']
 const bundle=files.map(f=>read(dir+f+'.js')).join('\n').replace(/boot\(\)\s*$/,'').replace('if(!location.hash.startsWith("#phone="))','if(false)')
 await page.addScriptTag({content:bundle})
 await page.evaluate(m=>{
  profile={id:'test',name:'Teste'};me={owner:true}
  window.jobs=[]
  window.delayRequest=body=>new Promise((ok,fail)=>jobs.push({body,ok,fail}))
  if(m){
   onlineMode=true;privateM=false
   tracks=Array.from({length:2000},(_,i)=>({id:String(i),title:'Faixa '+i,artist:'Grupo '+i,album:'Album',ext:'mp3'}))
   byId=new Map(tracks.map(x=>[x.id,x]));current=tracks[0];queue=tracks;pos=0;opts={};likes=[];state={}
   document.querySelector('nav').innerHTML=navigation50()
   api=(op,body)=>body?.action==='state'?delayRequest(body):Promise.resolve({})
   auto900=()=>{}
   playerUI()
   window.tap=id=>document.querySelector('#transport [data-a=like]').click()
  }else{
   library={items:[{id:'a',liked:false,title:'Filme',meta:{}}],notes:[],history:[]}
   screen='home';main.innerHTML='<div class="hero"><button data-action="like" data-value="a">+ Minha lista</button></div><div id="rails12"></div>'
   api=(op,body)=>op==='like'?delayRequest(body):Promise.resolve({})
  }
 },music)
 if(music){
  assert.deepEqual(await page.evaluate(()=>{
    page95('home','')
    window.counter=document.querySelector('.rail95 [data-a=likes] small')
    const cover=$('#now .cover'),transport=$('#transport [data-a=toggle]')
    refreshTransportFluid()
    toggleFavoriteFluid('0');toggleFavoriteFluid('0');toggleFavoriteFluid('0');toggleFavoriteFluid('1')
    return [likes.slice(),jobs.length,$('#transport [data-a=like]').getAttribute('aria-pressed'),cover===$('#now .cover'),transport===$('#transport [data-a=toggle]')]
  }),[['1','0'],1,'true',true,true])
  assert.equal(await page.evaluate(()=>counter.textContent),'2')
  await page.evaluate(()=>jobs.shift().ok())
  assert.deepEqual(await page.evaluate(()=>jobs[0].body.value),['1','0'])
  await page.evaluate(()=>jobs.shift().fail(Error('offline')))
  assert.deepEqual(await page.evaluate(()=>likes),['0'])
  assert.equal(await page.evaluate(()=>counter.textContent),'1')
  await page.evaluate(()=>tap())
  assert.equal(await page.evaluate(()=>counter.isConnected&&counter.textContent),'0')
  await page.waitForFunction(()=>jobs.length===1)
  assert.equal(await page.evaluate(()=>$('#transport [data-a=like]').disabled),false)
  await page.evaluate(()=>jobs.shift().ok())
  await page.evaluate(()=>{navigate('search');const el=$('#filter');for(const v of ['A','Grupo','Grupo 1999']){el.value=v;el.dispatchEvent(new Event('input'))}})
  await page.waitForSelector('#results [data-a=artist50]',{timeout:3500})
  assert.equal(await page.locator('#results [data-a=artist50]').first().textContent(),'Grupo 1999')
 }else{
  assert.deepEqual(await page.evaluate(()=>{
   like17('a');like17('a')
   return [library.items[0].liked,jobs.length,$('.hero button').getAttribute('aria-pressed')]
  }),[false,1,'false'])
  await page.evaluate(()=>jobs.shift().ok())
  assert.equal(await page.evaluate(()=>jobs[0].body.liked),false)
  await page.evaluate(()=>jobs.shift().fail(Error('failed')))
  assert.deepEqual(await page.evaluate(()=>[library.items[0].liked,$('.hero button').getAttribute('aria-pressed')]),[true,'true'])
  await page.evaluate(()=>{
   let value=20
   window.seeks=[]
   const video={duration:200,isConnected:true,get currentTime(){return value},set currentTime(n){value=n;seeks.push(n)}}
   for(let i=0;i<6;i++)skipFluid(video,10)
  })
  await page.waitForTimeout(180)
  assert.deepEqual(await page.evaluate(()=>seeks),[30,80])
 }
 assert.deepEqual(errors,[])
 console.log('PASS',dir)
 await page.close()
 }
}finally{await browser.close()}
