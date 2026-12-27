// Private processing service. No general-purpose proxy, file URLs or credentials in client requests.
export async function enqueuePlay(env, raw, post = fetch) {
  if (!env?.PLAY_PROCESSOR || !env.PLAY_PROCESSOR_TOKEN) return [503, { error: 'Processador ainda não conectado.' }];
  const target = new URL(env.PLAY_PROCESSOR);
  if (target.protocol !== 'https:' || target.username || target.password || target.search || target.hash)
    return [503, { error: 'Confira a origem do processador.' }];
  let job;
  try { job=JSON.parse(raw); } catch { return [400, {}]; }
  if (!['transcode','subtitles','recommendations'].includes(job?.operation) ||
      typeof job.title !== 'string' || !job.title.trim() || job.title.length>160 ||
      !/^[a-f0-9-]{36}$/.test(job.id)) return [400, {error:'Pedido inválido.'}];
  const result=await post(new URL('/v1/media/jobs',target),{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
    headers:{Authorization:'Bearer '+env.PLAY_PROCESSOR_TOKEN,'Content-Type':'application/json','Idempotency-Key':job.id},
    body:JSON.stringify({version:1,operation:job.operation,title:job.title.trim(),locale:'pt-BR',reviewRequired:true})
  });
  if(!result.ok)return [502,{error:'Processador recusou o pedido.'}];
  const {id}=await result.json();
  return typeof id==='string' && /^[a-zA-Z0-9_-]{1,96}$/.test(id) ? [202,{id}]:[502,{error:'O serviço não confirmou o protocolo.'}];
}
