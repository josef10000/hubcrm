import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import ts from 'typescript'
const src=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const db=new DatabaseSync(':memory:')
for(const sql of JSON.parse('['+src('schema.txt').trim().slice(0,-1)+']'))db.exec(sql)
db.exec("CREATE TABLE Config(Key TEXT PRIMARY KEY,Value TEXT)")
const d1={prepare:s=>({bind:(...a)=>stmt(s,a),all:()=>stmt(s,[]).all()})}
function stmt(s,a){let q=db.prepare(s);return {first:k=>k?q.get(...a)?.[k]:q.get(...a),run:()=>({meta:q.run(...a)}),all:()=>({results:q.all(...a)})}}
let count=0
const fetch=async url=>{
 count++
 const title=new URL(url).searchParams.get('track_name')
 if(title==='missing')return new Response('',{status:404})
 if(title==='limit')return new Response('',{status:429,headers:{'Retry-After':'180'}})
 return Response.json({trackName:title,artistName:'Teste',duration:title==='review'?190:100,instrumental:title==='instrumental',syncedLyrics:title==='sync'?'[00:01]Teste':null,plainLyrics:title==='plain'?'Teste':null})
}
const [lookup,report]=Function('fetch',ts.transpile(src('lyrics.ts.txt'),{target:ts.ScriptTarget.ES2022})+';return [lookup151,report151]')(fetch)
for(const title of ['sync','plain','missing','review','instrumental','manual','limit'])db.prepare('INSERT INTO MusicTrack(id,title,artist,meta) VALUES(?,?,?,?)').run(title,title,'Teste',JSON.stringify({duration:100,lyrics:title==='manual'?'Teste':''}))
assert.equal(await lookup(d1,'sync',1),null)
await Promise.all([lookup(d1,'sync',0),lookup(d1,'sync',0)])
assert.equal(count,1)
for(const title of ['sync','plain','missing','review','instrumental','manual'])assert.equal((await lookup(d1,title,0)).kind,title==='sync'?'synced':title)
assert.equal(count,7)
await lookup(d1,'missing',0)
assert.equal(count,7)
assert.equal((await report(d1)).review.length,1)
await lookup(d1,'limit',0)
assert.ok(Number(db.prepare("SELECT Value FROM Config").get().Value)>Date.now()+170000)
console.log('PASS lyrics: concurrent requests, cache, age, manual, instrumental, duration, review, backoff')
const rank=Function(ts.transpile(src('lyrics.ts.txt'),{target:ts.ScriptTarget.ES2022})+';return rank152')()
const candidate={id:100,artistName:'José',trackName:'Rigoletto: La Donna e mobile',duration:132,hasSyncedLyrics:true}
const suggestions=rank('Rigoletto: “La donna è mobile”','Jose','Outro',130,[candidate,{...candidate,id:101,trackName:'Outro: La Donna e mobile'},{...candidate,id:102,duration:150}])
assert.equal(suggestions.length,2)
assert.ok(suggestions[0].safe&&suggestions[0].score-suggestions[1].score>=10)
assert.ok(!rank(candidate.trackName,'José','A',129,[candidate])[0].safe)

const folder=[{id:'song',name:'Teste.mp3',size:42},{id:'side',name:'TESTE.LRC',size:22}]
d1.batch=async jobs=>jobs.map(j=>j.run())
const scan=Function('GoogleDrive','musicDelta','fetch',ts.transpile(src('sync.ts.txt'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}).replaceAll('export ','')+';return scanMusic')(
 class {async listFolder(){return {files:folder}} async getAccessToken(){return 'mock'}},
 async()=>({skip:false,commit:async()=>{}}),async()=>new Response('[00:02.00]Teste'))
const readSide=async()=>{
 await scan({DB:d1},false,true)
 return JSON.parse(db.prepare("SELECT meta FROM MusicTrack WHERE id='song'").get().meta).sideLyrics
}
assert.equal(await readSide(),'[00:02.00]Teste')
folder.push({id:'duplicate',name:'teste.wav',size:100})
assert.equal(await readSide(),undefined)
folder.pop()
assert.equal(await readSide(),'[00:02.00]Teste')
folder.pop()
assert.equal(await readSide(),undefined)
