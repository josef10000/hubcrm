import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {stripTypeScriptTypes} from 'node:module'
import {readFileSync} from 'node:fs'
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE Config(Key TEXT PRIMARY KEY,Value TEXT);'+JSON.parse('['+readFileSync(new URL('schema.txt',import.meta.url),'utf8').trim().slice(0,-1)+']').join(';'))
const env={DB:{prepare(sql){return {bind(...args){const q=db.prepare(sql);return {all:()=>({results:q.all(...args)}),first:k=>q.get(...args)?.[k],run:()=>({meta:q.run(...args)})}}}},batch:async rows=>rows.map(q=>q.run())}}
const src=readFileSync(process.env.DRIVEFLIN_BUILD+'/src/sync.ts','utf8')
const code=stripTypeScriptTypes(src.slice(src.indexOf('export async function musicDelta'),src.indexOf('export async function runSync')).replaceAll('export ',''))
const googleFolder='application/vnd.google-apps.folder'
let calls=0
class Drive{
 getAccessToken(){return 'local'}
 listFolder(id){
 calls++
 if(id==='album')return {files:[{id:'track',name:'01 Luz.mp3',size:'3710'},{id:'other',name:'other.mkv'}]}
 if(id==='artist')return {files:[{id:'album',name:'Sol',mimeType:googleFolder}]}
 return {files:[{id:'artist',name:'Aurora',mimeType:googleFolder}]}
 }
}
const responses=[{startPageToken:'a'},{changes:[{fileId:'track2',file:{id:'track2',name:'02 Mar.flac',parents:['album']}}],newStartPageToken:'b'},{changes:[{fileId:'track',removed:true}],newStartPageToken:'c'},{changes:[],newStartPageToken:'d'}]
const run=Function('GoogleDrive','fetch',code+';return scanMusic')(Drive,async()=>Response.json(responses.shift()))
for(const expected of [1,2,1,1]){
 const r=await run(env)
 assert.ok(r.ok);assert.equal(r.count,expected);assert.equal(calls,3)
 const track=db.prepare('SELECT * FROM MusicTrack LIMIT 1').get()
 assert.equal(track.artist,'Aurora');assert.equal(track.album,'Sol')
 console.log(expected,track.title,r.incremental)
}
