import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {driveDelta} from './cinema/drive-delta.ts'
test('Drive incremental com paginação, restauração do cursor e remoções',async t=>{
 const db=new DatabaseSync(':memory:')
 db.exec("CREATE TABLE Config(Key TEXT PRIMARY KEY,Value TEXT); CREATE TABLE Libraries(Id TEXT,FolderId TEXT,CollectionType TEXT);INSERT INTO Libraries VALUES('cinema','movies','movies')")
 const env={CINEMA_INCREMENTAL:true,DB:{
  prepare(sql){return {bind(...args){const q=db.prepare(sql);return {all:()=>({results:q.all(...args)}),first:k=>q.get(...args)?.[k],run:()=>q.run(...args)}}}},
  batch:async rows=>rows.map(q=>q.run())
 }}
 let calls=0
 const drive=()=>({getAccessToken:async()=>'mock',listFolder:async()=>{calls++;return {files:[{id:'a',name:'A.mp4'},{id:'b',name:'B.mp4'}]}}})
 let responses=[{startPageToken:'t1'}]
 t.mock.method(globalThis,'fetch',async()=>Response.json(responses.shift()||{},{status:200}))
 const a=drive(),first=await driveDelta(env,a,100,{})
 assert.equal(first.skip,false)
 await a.listFolder('movies');await a.listFolder('movies');await first.commit()
 assert.equal(calls,1)
 const token=()=>JSON.parse(db.prepare("SELECT Value FROM Config WHERE Key='CinemaChanges32'").get().Value).token
 assert.equal(token(),'t1')
 responses=[{changes:[],newStartPageToken:'t2'}]
 const idle=await driveDelta(env,drive(),200,{})
 assert.equal(idle.skip,true);await idle.commit()
 const change=(id,name,folder='movies')=>({fileId:id,file:{id,name,parents:[folder]}})
 const pages=[{changes:[change('a','Renomeado.mp4'),{fileId:'b',removed:true}],nextPageToken:'more'},{changes:[change('c','C.mp4'),change('d','Particular.mp4','other')],newStartPageToken:'t3'}]
 responses=pages.slice()
 const b=drive(),delta=await driveDelta(env,b,300,{})
 assert.deepEqual((await b.listFolder('movies')).files.map(f=>f.name),['Renomeado.mp4','C.mp4'])
 assert.ok(delta.removed.has('b'));assert.equal(calls,1)
 assert.equal(token(),'t2')
 responses=pages.slice()
 const c=drive(),retry=await driveDelta(env,c,400,{})
 await c.listFolder('movies');await retry.commit()
 assert.equal(token(),'t3')
 responses=[{}, {startPageToken:'t4'}]
 const d=drive(),reset=await driveDelta(env,d,500,{})
 await d.listFolder('movies');assert.equal(calls,2);await reset.commit()
 assert.equal(token(),'t4')
 db.close()
})
