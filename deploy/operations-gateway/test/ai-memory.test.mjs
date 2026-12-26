import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {publishMemory,recallMemory,probeAkita} from '../ai-memory.mjs';
import {parseHermesResult} from '../hermes.mjs';

const who={orgId:'org',userId:'jose',agentId:'davinci'};
const claim={execution:{source:'hub',agentId:'davinci'},agent:{id:'davinci'},memoryOwnerUid:'jose'};
const note={title:'Proposta',body:'Azul',category:'Empresa',confidence:'Alta',type:'Fato'};
const input={...who,version:1,memories:[note]};
test('MCP operator replacement and owner-specific HTTP recall with expiry and revocation',async t=>{
  let page;
  const server=createServer(async(req,res)=>{
    if(req.method==='POST'){
      let raw='';
      for await(const chunk of req) raw+=chunk;
      const msg=JSON.parse(raw);
      assert.equal(req.url,'/mcp');
      assert.equal(req.headers.authorization,'Bearer '+'w'.repeat(32));
      assert.equal(msg.params.name,'memory_write_page');
      page=msg.params.arguments;
      res.end(JSON.stringify({result:{content:[{text:JSON.stringify({path:page.path})}]}}));
    }else{
      assert.equal(req.headers.authorization,'Bearer '+'r'.repeat(32));
      res.end(JSON.stringify({...page,body_markdown:page.body}));
    }
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const env={HUB_MEMORY_URL:'http://127.0.0.1:'+server.address().port,HUB_MEMORY_WRITE_TOKEN:'w'.repeat(32),
    HUB_MEMORY_READ_TOKEN:'r'.repeat(32),HUB_MEMORY_ENABLED:'true',HUB_MEMORY_AGENTS:'davinci'};
  const reader={...env,HUB_MEMORY_WRITE_TOKEN:undefined};
  await publishMemory({...input,memories:[note,{...note,expires:'2020-01-01'}]},who,env);
  assert.deepEqual(await recallMemory(who,claim,reader),[{...note,expires:''}]);
  const active={...reader,HUB_MEMORY_OWNER_UID:who.userId};
  assert.equal((await probeAkita(who,active)).status,'ready');
  assert.equal((await probeAkita({...who,orgId:'wrong'},active)).status,'unavailable');
  assert.equal((await probeAkita(who,env)).status,'error');
  assert.deepEqual(await recallMemory(who,{...claim,execution:{...claim.execution,requestKey:'lab15:01'}},active),[]);
  assert.deepEqual(await recallMemory(who,claim,env),[]);
  await assert.rejects(recallMemory(who,{...claim,memoryOwnerUid:'other'},reader));
  await assert.rejects(recallMemory({...who,orgId:'other'},claim,reader));
  const brand={...who,brandId:'brand_one'};
  const scoped={...reader,HUB_MEMORY_BRANDS:'brand_one,brand_two'};
  const run=brandId=>({...claim,execution:{...claim.execution,brandId}});
  await publishMemory({...input,...brand},brand,env);
  assert.deepEqual(await recallMemory(who,run('brand_one'),reader),[]);
  assert.deepEqual(await recallMemory(who,run('brand_one'),scoped),[{...note,expires:''}]);
  await assert.rejects(recallMemory(who,run('brand_two'),scoped));
  await assert.rejects(recallMemory(who,claim,reader));
  await publishMemory({...input,memories:[]},who,env);
  assert.deepEqual(await recallMemory(who,claim,reader),[]);
});
test('deny personal notes, sensitive material, wrong scope and external prompts', async()=>{
  for(const change of [{category:'Pessoal'},{body:'senha secreta'},{body:'financeiro pessoal'}])
    await assert.rejects(publishMemory({...input,memories:[{...note,...change}]},who,{}),/AI_MEMORY_REJECTED/);
  await assert.rejects(publishMemory({...input,userId:'outro'},who,{}),/AI_MEMORY_REJECTED/);
  const env={HUB_MEMORY_ENABLED:'true',HUB_MEMORY_AGENTS:'davinci'};
  for (const change of [{source:'whatsapp'},{source:'chat'},{parentExecutionId:'other'}])
    assert.deepEqual(await recallMemory(who,{...claim,execution:{...claim.execution,...change}},env),[]);
  assert.deepEqual(await recallMemory(who,claim,{}),[]);
  assert.deepEqual(await recallMemory({...who,enableCodingTools:true},claim,env),[]);
});
test('propagates only attested integer token usage',()=>{
  const parse=usage=>parseHermesResult(JSON.stringify({type:'result',text:'done',exit_code:0,usage}),0);
  assert.deepEqual(parse({input_tokens:123,output_tokens:0}),{...parse(),inputTokens:123,outputTokens:0});
  assert.deepEqual(parse({input_tokens:1e10,output_tokens:-1}),parse());
});
