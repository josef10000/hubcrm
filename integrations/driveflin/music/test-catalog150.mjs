import { DatabaseSync } from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(`CREATE TABLE MusicTrack(id TEXT PRIMARY KEY,title TEXT,artist TEXT,album TEXT,bytes INT,ext TEXT,folder TEXT,family INTEGER,meta TEXT);
CREATE TABLE Items(Id TEXT,Name TEXT,Type TEXT,Size INT,PrimaryImageFileId TEXT,TmdbId TEXT);
CREATE TABLE CinemaFamily(id TEXT);CREATE TABLE Config(Key TEXT,Value TEXT);CREATE TABLE MusicLog(seconds INT);
WITH RECURSIVE t(n) AS(SELECT 1 UNION ALL SELECT n+1 FROM t WHERE n<5123)
INSERT INTO MusicTrack SELECT printf('%05d',n),'Faixa '||n,'Pessoa','Álbum',n,'mp3','Pasta',0,'{}' FROM t;
INSERT INTO Items SELECT id,'Filme '||id,'Movie',bytes,null,null FROM MusicTrack;`)
const src=readFileSync(new URL('api.txt',import.meta.url),'utf8')
const endpoint=new (Object.getPrototypeOf(async()=>{}).constructor)('body','device','q','status','c','error','musicRoot','read','action',src.slice(src.indexOf("if(action==='page150'"),src.indexOf("if(action==='batch150'")))
const q=(sql,...args)=>({all:()=>({results:db.prepare(sql).all(...args)}),first:k=>{let row=db.prepare(sql).get(...args);return k?row?.[k]:row}})
const run=(body,owner=true)=>endpoint(body,{owner},q,async()=>null,{json:x=>x},(_,s)=>s,'',false,'page150')
for(const kind of ['music','play']){
 const body={kind,size:25,sort:'size'}
 assert.equal(await run(body,false),403)
 const first=await run(body),last=await run({...body,page:999})
 assert.equal(first.count,5123);assert.equal(last.page,205)
 assert.equal((first.rows||first.tracks).length,25)
 assert.equal((last.rows||last.tracks).length,23)
 assert.equal((first.rows||first.tracks)[0].bytes,5123)
 assert.equal((await run({...body,query:"' OR 1=1 --"})).count,0)
 assert.equal((await run({...body,query:'5123'})).count,1)
 assert.equal((await run({...body,filter:'family'})).count,0)
}
console.log('PASS 5123 tracks + 5123 films, totals, owner, filter, order and page bounds')
db.exec(`UPDATE MusicTrack SET artist='',meta='{"artist":"Cantora","title":"Nova","picture":"1","duration":123}' WHERE id='00001';
UPDATE MusicTrack SET album='' WHERE id='00002';`)
const corrected=await run({kind:'music',query:'nova'})
assert.equal(corrected.count,1)
assert.equal(corrected.tracks[0].artist,'Cantora')
assert.equal(corrected.totals.noart,5122)
assert.equal(corrected.totals.credits,1)
for(const [filter,count] of [['art',5122],['credits',1],['time',5122],['missing',5122]]){
 assert.equal((await run({kind:'music',filter})).count,count)
 assert.equal((await run({kind:'music',filter,query:'Nova'})).count,0)
}
console.log('PASS edited metadata and combined quality filters')
