import {test} from 'node:test';
import assert from 'node:assert/strict';
import {enqueuePlay} from './play9.mjs';
test('processador opcional falha fechado e só encaminha campos autorizados',async()=>{
 const env={PLAY_PROCESSOR:'https://processor.example',PLAY_PROCESSOR_TOKEN:'fixture'};
 const job=JSON.stringify({operation:'subtitles',title:'Viagem à Lua',id:crypto.randomUUID(),profile:'privado'});
 assert.equal((await enqueuePlay({},job))[0],503);
 assert.equal((await enqueuePlay(env,'{}'))[0],400);
 const [status,result]=await enqueuePlay(env,job,async(url,options)=>{
   assert.equal(url.pathname,'/v1/media/jobs');
   assert.equal(options.redirect,'error');
   assert.equal(JSON.parse(options.body).profile,undefined);
   assert.equal(JSON.parse(options.body).reviewRequired,true);
   return Response.json({id:'job_1'});
 });
 assert.equal(status,202);
 assert.equal(result.id,'job_1');
});
