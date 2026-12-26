// Deliberately no capture hooks. Only an explicit, owner-reviewed snapshot crosses
// this boundary. Execution prompts, tool output and production data stay outside.
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { safeId } from './config.mjs';

const path = 'hub/approved.md';
const categories = new Set(['DaVinci','Empresa','Agente','Produto','Nicho','Projeto','Campanha','Desenvolvimento','Decisão','Experimento','Erro e aprendizado']);
const sensitive = /(?:bearer\s+|hubrt_|sk-[\w-]{12}|cfut_|-----BEGIN|password|senha|credential|api.?key|\btoken\b|financeir|\bpix\b|\bcpf\b|\biban\b|conta banc|\b(?:\d[ -]?){13,19}\b)/i;
const fail = () => { throw new Error('AI_MEMORY_REJECTED'); };

function scope({orgId,userId,agentId,brandId}) {
  if (!safeId(orgId) || !safeId(agentId) || typeof userId !== 'string' || !/^[\w-]{1,128}$/.test(userId)) fail();
  if(brandId!==undefined&&!safeId(brandId))fail();
  const digest = createHash('sha256').update(JSON.stringify(brandId===undefined?[orgId,userId,agentId]:[orgId,userId,agentId,brandId])).digest('hex');
  return {workspace:'hub',project:'agent-'+digest.slice(0,40),path};
}

function endpoint(env, route) {
  const base = new URL(env.HUB_MEMORY_URL);
  if (base.pathname !== '/' || base.username || base.password || base.search || base.hash ||
      (base.protocol !== 'https:' && !(base.protocol === 'http:' && ['127.0.0.1','localhost','ai-memory'].includes(base.hostname)))) fail();
  return new URL(route, base);
}

async function request(env, route, token, body) {
  if (!token || token.length < 24) fail();
  const response = await fetch(endpoint(env,route), {
    signal: AbortSignal.timeout(4000), redirect:'error', method:body?'POST':'GET',
    headers:{ Authorization: 'Bearer '+token, Accept:'application/json, text/event-stream', 'Content-Type':'application/json' },
    ...(body ? {body:JSON.stringify(body)} : {}),
  });
  if(!response.ok) fail();
  let text='';
  const decoder = new TextDecoder();
  for await (const chunk of response.body) {
    text += decoder.decode(chunk,{stream:true});
    if(text.length>100000) fail();
  }
  return JSON.parse(text + decoder.decode());
}

function normalize(input, who, now = new Date()) {
  if(input.version!==1 || !Array.isArray(input.memories) || input.memories.length>100 ||
     ['agentId','orgId','userId','brandId'].some(k=>input[k]!==who[k])) fail();
  const today=now.toISOString().slice(0,10);
  const memories=[];
  for (const {category,title,body,confidence,type,expires=''} of input.memories) {
    if (!categories.has(category) || ![title,body,confidence,type,expires].every(x=>typeof x==='string') ||
        (expires && !/^\d{4}-\d\d-\d\d$/.test(expires))) fail();
    if (expires && expires < today) continue;
    const note={category,title,body,type,confidence,expires};
    if (sensitive.test(JSON.stringify(note))) fail();
    memories.push(note);
  }
  const snapshot={version:1,...who,memories};
  if(Buffer.byteLength(JSON.stringify(snapshot))>16000) fail();
  return snapshot;
}

// Operator-only replacement via the upstream MCP protocol. Never registered
// among the model's tools. Supplying an empty reviewed list revokes the page.
export async function publishMemory(input, who, env=process.env) {
  const key=scope(who);
  const payload=normalize(input,who);
  const result=await request(env,'/mcp',env.HUB_MEMORY_WRITE_TOKEN,{
    jsonrpc:'2.0',id:1,method:'tools/call',
    params:{name:'memory_write_page', arguments:{...key,body:JSON.stringify(payload)}},
  });
  if (!result.result || result.result.isError || JSON.parse(result.result.content[0].text).path!==path) fail();
  return {project:key.project,count:payload.memories.length};
}

export async function recallMemory(config, claim, env=process.env) {
  const {execution,agent,memoryOwnerUid:userId}=claim;
  if (execution.requestKey?.startsWith('lab15:') || (env.HUB_MEMORY_OWNER_UID && userId!==env.HUB_MEMORY_OWNER_UID) || env.HUB_MEMORY_ADMIN_TOKEN || env.HUB_MEMORY_WRITE_TOKEN) return [];
  if (env.HUB_MEMORY_ENABLED!=='true' || execution.source!=='hub' || execution.parentExecutionId ||
      execution.agentId!==agent.id || config.enableCodingTools || !env.HUB_MEMORY_AGENTS?.split(',').includes(agent.id)) return [];
  const who={orgId:config.orgId,userId,agentId:agent.id};
  if(execution.brandId!==undefined){
    if(!safeId(execution.brandId)||!env.HUB_MEMORY_BRANDS?.split(',').includes(execution.brandId))return [];
    who.brandId=execution.brandId;
  }
  const key=scope(who);
  const page=await request(env,'/api/v1/workspaces/hub/projects/'+key.project+'/pages/'+path,env.HUB_MEMORY_READ_TOKEN);
  if (page.workspace!==key.workspace || page.project!==key.project || page.path!==path) fail();
  return normalize(JSON.parse(page.body_markdown),who).memories;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const [, ,orgId,userId,agentId,brandId]=process.argv;
    let text='';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) {
      text+=chunk;
      if(text.length>512000) fail();
    }
    console.log(await publishMemory(JSON.parse(text),{orgId,userId,agentId,brandId}));
  } catch {
    console.error('Importação recusada. Confira autorização, escopo, tamanho e conteúdo.');
    process.exitCode=1;
  }
}

// Read a real scoped page. Never report contents, user identifiers, or upstream errors.
export async function probeAkita(config, env=process.env) {
  const version='Akita · Hub v1';
  if(env.HUB_MEMORY_ENABLED!=='true') return {version,status:'unknown',note:'Ativação pendente.'};
  const list=env.HUB_MEMORY_AGENTS?.split(',')||[];
  const owner=env.HUB_MEMORY_OWNER_UID;
  if(config.enableCodingTools||!owner||!list.length||list.length>20||!list.every(safeId) ||
    env.HUB_MEMORY_ADMIN_TOKEN||env.HUB_MEMORY_WRITE_TOKEN) return {version,status:'error',note:'Confira proprietário, agentes, isolamento de chaves e terminal.'};
  try {
    const outcomes=await Promise.allSettled([...new Set(list)].map(id=>recallMemory(config,{
      agent:{id},execution:{source:'hub',agentId:id},memoryOwnerUid:owner,
    },env)));
    const verified=outcomes.filter(row=>row.status==='fulfilled').length;
    if(verified!==outcomes.length) throw new Error();
    return {version,status:'ready',note:'Leitura autenticada nas páginas de referência verificadas.'};
  } catch {
    return {version,status:'unavailable',note:'Confira serviço, escopo e publicação das páginas aprovadas.'};
  }
}
