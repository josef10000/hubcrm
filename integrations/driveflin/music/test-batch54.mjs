// Node 24. Uses only in-memory SQLite and fake network responses.
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { stripTypeScriptTypes } from 'node:module'
import {readFileSync} from 'node:fs'
const file=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE Config(Key TEXT PRIMARY KEY,Value TEXT);'+JSON.parse('['+file('schema.txt').trim().slice(0,-1)+']').join(';'))
const env={BROWSER54:{},MEDIA_KEY:'fixture',ACOUSTID_CLIENT:'fixture',DB:{
 prepare(sql){return {bind(...args){const q=db.prepare(sql);return {all:()=>({results:q.all(...args)}),first:k=>q.get(...args)?.[k],run:()=>({meta:q.run(...args)})}}}},
 batch:async rows=>rows.map(q=>q.run())
}}
const src=stripTypeScriptTypes(file('batch.ts.txt'))
let score=.93,competing=false,lookupCount=0,launchCount=0
const release='de7900a8-970a-4e79-88b5-65deed5d2306'
async function network(url){
 if(url.includes('coverartarchive'))return new Response(new Uint8Array([255,216,255,217]),{headers:{'content-type':'image/jpeg'}})
 assert.match(url,/api.acoustid.org/)
 lookupCount++
 const song={title:'Ária',artists:[{name:'Cantor'}],releases:[{id:release,title:'Ópera'}]}
 return Response.json({status:'ok',results:[{score,recordings:[{...song,id:'first'},...(competing?[{...song,id:'second'}]:[])]}]})
}
const add=(id,meta={},size=1000)=>db.prepare("INSERT INTO MusicTrack(id,title,artist,album,bytes,ext,added,meta) VALUES(?, 'audio053','','',?,'mp3',1,?)").run(id,size,JSON.stringify(meta))
const meta=id=>JSON.parse(db.prepare('SELECT meta FROM MusicTrack WHERE id=?').get(id).meta)
const analysis={duration:130,fp:'same-recording'}
const runner=async(e,work)=>{
 launchCount++
 await work(async id=>{
  if(id==='race')db.prepare("UPDATE MusicTrack SET meta=? WHERE id=?").run(JSON.stringify({manual:true,title:'Preservar'}),id)
  if(id==='error')throw Error('Drive 503')
  return analysis
 })
}
const {batch54,identify54,ticket54,stream54}=new Function('fetch','runner','setTimeout',src+';browser54=runner;return {batch54,identify54,ticket54,stream54}')(network,runner,cb=>cb())
const test={title:'audio053',meta:'{}'}
const builtin=await identify54(env,test,{...analysis,artist:'Symples Sessions',title:'Café das Sete',album:'Entre Sol e Neon'})
assert.equal(builtin.m.batchState,'done')
assert.equal(lookupCount,0)
competing=true
assert.equal((await identify54(env,test,analysis)).m.batchState,'review')
competing=false;score=.89
assert.equal((await identify54(env,test,analysis)).m.batchState,'review')
score=.90
const ticket=await ticket54(env,'one',String(Date.now()+20000))
assert.equal(await stream54({env,req:{header:()=>ticket},notFound:()=>404},'two'),404)
add('locked',{manual:true})
add('oversize',{},32000001)
add('one');add('two');add('race');add('error');add('retry',{batchState:'review',attempts54:3})
await batch54(env)
assert.equal(meta('locked').batchState,undefined)
assert.equal(meta('oversize').batchState,undefined)
assert.equal(meta('one').audio54,meta('two').audio54)
assert.equal(meta('one').artist,'Cantor')
assert.equal(meta('one').album,'Ópera')
assert.ok(meta('one').picture)
assert.deepEqual(meta('race'),{manual:true,title:'Preservar'})
assert.equal(meta('error').attempts54,1)
assert.equal(meta('retry').batchState,'done')
add('new')
await batch54(env)
assert.equal(launchCount,1)
db.prepare("UPDATE Config SET Value=json_set(Value,'$.runs',7,'$.at',0) WHERE Key='MusicBudget54'").run()
await batch54(env)
assert.equal(launchCount,1)
console.log('PASS batch54: metadata, covers, duplicates, ticket scope, manual edits, retries and budgets')

// A 100-track import spanning three simulated UTC budgets. No live storage.
db.exec("DELETE FROM MusicTrack; DELETE FROM Config")
for(let i=0;i<100;i++)add('bulk'+i)
for(const expected of [42,84,100]){
 db.exec("UPDATE Config SET Value=json_set(Value,'$.day','previous') WHERE Key='MusicBudget54'")
 for(let tick=0;tick<8;tick++){
  db.exec("UPDATE Config SET Value=json_set(Value,'$.at',0) WHERE Key='MusicBudget54'")
  await batch54(env)
 }
 assert.equal(db.prepare("SELECT count(*) AS n FROM MusicTrack WHERE json_extract(meta,'$.batchState')='done'").get().n,expected)
}
console.log('PASS: 100 simulated tracks across 3 daily budgets')
