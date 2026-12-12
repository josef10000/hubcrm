import http from 'node:http';
import pg from 'pg';
import {verify,documentPath} from './token.mjs';
const secret=process.env.DATA_SIGNING_KEY||'';
if(secret.length<32)throw new Error('DATA_SIGNING_KEY must contain at least 32 characters');
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:10});
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');
 const reply=(code,value)=>{res.statusCode=code;res.end(JSON.stringify(value))};
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/health'&&req.method==='GET'){await pool.query('select 1');return reply(200,{ready:true})}
  let org;try{org=verify(/^Bearer (.+)$/.exec(req.headers.authorization||'')?.[1],secret)}catch{return reply(401,{error:'unauthorized'})}
  if(url.pathname==='/document'&&req.method==='GET'){
   const {path}=documentPath(url.searchParams.get('path'),org);
   const result=await pool.query('SELECT path,data,revision FROM hub_documents WHERE path=$1 AND org_id=$2',[path,org]);
   return reply(result.rowCount?200:404,result.rows[0]||{error:'missing'});
  }
  if(url.pathname==='/collection'&&req.method==='GET'){
   const parent=url.searchParams.get('path');documentPath(parent+'/check',org);
   const after=url.searchParams.get('after')||'';
   const result=await pool.query('SELECT path,data,revision,id FROM hub_documents WHERE parent=$1 AND org_id=$2 AND id>$3 ORDER BY id LIMIT 101',[parent,org,after]);
   return reply(200,{documents:result.rows.slice(0,100),cursor:result.rows.length>100?result.rows[99].id:null});
  }
  if(url.pathname==='/transaction'&&req.method==='POST'){
   let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>1048576)return reply(413,{error:'too large'})}
   const {writes}=JSON.parse(raw);
   if(!Array.isArray(writes)||!writes.length||writes.length>50)return reply(400,{error:'invalid writes'});
   const normalized=writes.map(write=>({...documentPath(write.path,org),data:write.data,revision:write.revision}));
   if(new Set(normalized.map(w=>w.path)).size!==normalized.length||normalized.some(w=>!Number.isSafeInteger(w.revision)||w.revision<0||!w.data||Array.isArray(w.data)||typeof w.data!=='object'))return reply(400,{error:'invalid writes'});
   const client=await pool.connect();
   try{
    await client.query('BEGIN');
    // Stable ordering reduces deadlocks between overlapping batches.
    for(const write of normalized.sort((a,b)=>a.path.localeCompare(b.path))){
     if(write.revision===0){
      await client.query('INSERT INTO hub_documents(path,org_id,parent,id,data) VALUES($1,$2,$3,$4,$5)',[write.path,org,write.parent,write.id,write.data]);
     }else{
      const result=await client.query('UPDATE hub_documents SET data=$1,revision=revision+1,updated_at=now() WHERE path=$2 AND org_id=$3 AND revision=$4',[write.data,write.path,org,write.revision]);
      if(!result.rowCount)throw Object.assign(new Error('conflict'),{code:'23505'});
     }
    }
    await client.query('COMMIT');return reply(200,{saved:true});
   }catch(error){await client.query('ROLLBACK');if(['23505','40001','40P01'].includes(error.code))return reply(409,{error:'conflict'});throw error}finally{client.release()}
  }
  reply(404,{error:'missing'});
 }catch(error){console.error('data request failed',error.code||error.name);reply(error instanceof SyntaxError||error.message==='invalid path'?400:500,{error:'request failed'})}
}).listen(8092,'0.0.0.0');
