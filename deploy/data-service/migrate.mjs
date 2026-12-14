// Run from this directory with server credentials. Never exposes credentials to the browser.
import {createReadStream,createWriteStream} from 'node:fs';
import {createInterface} from 'node:readline';
import {createHash,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import pg from 'pg';
import {moduleScope,inScope} from './scope.mjs';
const [operation,file,...args]=process.argv.slice(2);
const scope=moduleScope(args);
if(!['export','import','verify'].includes(operation)||!file)throw new Error('Usage: node migrate.mjs export|import|verify file.ndjson [org collection]');
import {encode} from './codec.mjs';
if(operation==='export'){
 const admin=createRequire(new URL('../../package.json',import.meta.url))('firebase-admin');
 admin.initializeApp({credential:admin.credential.applicationDefault()});
 const db=admin.firestore(),out=createWriteStream(file,{flags:'wx',mode:0o600});
 let count=0;
 async function collection(ref){
  // listDocuments includes missing parent documents with live child collections.
  for(const reference of await ref.listDocuments()){
   const doc=await reference.get();
   if(doc.exists){const line=JSON.stringify({path:reference.path,data:encode(doc.data())})+'\n';if(!out.write(line))await new Promise(resolve=>out.once('drain',resolve));count++}
   for(const child of await reference.listCollections())await collection(child);
  }
 }
 if(scope)await collection(db.collection(scope));
 else for(const ref of await db.listCollections())await collection(ref);
 await new Promise((resolve,reject)=>{out.on('error',reject);out.end(resolve)});
 console.log(JSON.stringify({documents:count,file}));await admin.app().delete();
}else{
 const pool=new pg.Pool({connectionString:process.env.DATABASE_URL});
 const client=await pool.connect();let count=0;const digest=createHash('sha256');
 try{
  await client.query('BEGIN');
  for await(const line of createInterface({input:createReadStream(file),crlfDelay:Infinity})){
   if(!line.trim())continue;digest.update(line+'\n');const row=JSON.parse(line);
   if(!inScope(row.path,scope)||row.data?.$hub!=='map')throw new Error('invalid export record');
   const parts=row.path.split('/');
   if(operation==='import')await client.query('INSERT INTO hub_documents(path,org_id,parent,id,data) VALUES($1,$2,$3,$4,$5)',[row.path,parts[0]==='organizations'?parts[1]:null,parts.slice(0,-1).join('/'),parts.at(-1),row.data]);
   else{const result=await client.query('SELECT data FROM hub_documents WHERE path=$1',[row.path]);if(!result.rowCount||JSON.stringify(sort(result.rows[0].data))!==JSON.stringify(sort(row.data)))throw new Error('verification mismatch at '+row.path)}
   count++;
  }
  const sha256=digest.digest('hex');
  if(operation==='import')await client.query('INSERT INTO hub_migration_runs(id,document_count,sha256) VALUES($1,$2,$3)',[randomUUID(),count,sha256]);
  await client.query('COMMIT');console.log(JSON.stringify({operation,documents:count,sha256}));
 }catch(error){await client.query('ROLLBACK');throw error}finally{client.release();await pool.end()}
}
function sort(value){return Array.isArray(value)?value.map(sort):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,sort(value[k])])):value}
