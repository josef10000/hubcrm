import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
for(const width of [360,1366]){
 const p=await browser.newPage({viewport:{width,height:780},serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const items=Array.from({length:12},(_,i)=>({id:'m'+i,kind:'Movie',title:'Cinema '+i,duration:600,position:i?0:60,meta:{id:i+1,genres:['Comédia'],people:[]}}))
 await p.route('https://local.test/**',r=>r.fulfill({body:read('index.html').replace(/<script[^>]*>[\s\S]*?<\/script>/g,''),contentType:'text/html'}))
 await p.goto('https://local.test/')
 await p.addStyleTag({content:['premiere','club','sessions','admin','play900','menu900'].map(k=>read(k+'.css')).join('\n')})
 const bundle=['client','cinema6','studio','premiere','club','sessions','play900','menu900','sound930'].map(f=>read(f+'.js')).join('\n')
 await p.addScriptTag({content:bundle.replace('if(!location.hash.startsWith("#phone="))','if(false)')})
 await p.evaluate(items=>{
 profile={id:'p',name:'Teste'};me={owner:true,style:{},profiles:[profile]}
 library={items,history:[],top:[],wishes:[],notes:[{item:'tmdb-movie1',value:'Cinema 0',kind:'later'}]}
 api=async()=>({})
 home()
 },items)
 assert.equal(await p.locator('[data-rail="Em cartaz"] article').count(),6)
 assert.deepEqual(await p.evaluate(async()=>{
 const r={items:library.items,queue:[]}
 for(const [voter,n] of [['a',0],['b',1],['a',1]])await command900(r,{cmd:'vote',n,voter})
 return [votes2000(r),seasonGaps2000([{episode:1},{episode:3}]),wishRows2000()[0].status]
 }),[[[1,2]],[2],'Assistindo'])
 await p.evaluate(()=>discover900())
 assert.equal(await p.locator('dialog[open] section .row900').count(),3)
 await p.evaluate(()=>{document.querySelector('dialog[open]').close();wishes2000()})
 assert.equal(await p.locator('.wish2000').count(),1)
 assert.deepEqual(await p.evaluate(()=>{
 document.querySelector('dialog[open]').close()
 const v=document.createElement('video'),track=v.addTextTrack('subtitles')
 track.mode='showing'
 const cue=new VTTCue(1,2,'Teste')
 track.addCue(cue);adjustCues2000(v,500);adjustCues2000(v,500)
 const start=cue.startTime;adjustCues2000(v,0)
 return [start,cue.startTime]
 }),[1.5,1])
 assert.deepEqual(errors,[])
 console.log('PASS',width)
 await p.close()
}
}finally{await browser.close()}
