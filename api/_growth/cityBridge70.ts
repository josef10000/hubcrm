import type {CityData60} from '../../src/domains/nexus/office/cityTypes60.js';

function config(org:string){
  const token=process.env.HUB_CITY_TOKEN;
  if(!token||!/^[\w-]{32,128}$/.test(token)||process.env.HUB_ORG_ID!==org)return;
  try{
    const url=new URL(process.env.HUB_CITY_URL??'');
    if(url.protocol==='https:'&&!url.username&&!url.password&&url.pathname==='/'&&!url.search&&!url.hash)return {origin:url.origin,token};
  }catch{ /* Local only */ }
}
export function cityConnected(org:string){return !!config(org);}
async function send(org:string,path:string,input:object){
  const server=config(org);
  if(!server)return;
  const response=await fetch(server.origin+path+'?orgId='+encodeURIComponent(org),{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(2200),
    headers:{authorization:'Bearer '+server.token,'content-type':'application/json'},body:JSON.stringify(input),
  });
  if(!response.ok)throw new Error('Gateway indisponível');
  return response;
}
export async function cityTicket(org:string){
  const server=config(org);
  if(!server)return {enabled:false};
  try{
    const response=await send(org,'/city/ticket',{});
    const payload=await response?.json();
    if(typeof payload?.ticket==='string'&&/^[\w-]{20,256}$/.test(payload.ticket)){
      return {enabled:true,url:server.origin.replace('https:','wss:')+'/city',ticket:payload.ticket};
    }
  }catch{ /* Keep local playback when the VPS is unreachable. */ }
  return {enabled:true};
}

// Only the server can publish an observation, never trust browser-supplied numbers.
export async function publishCity(org:string,data:CityData60){
  if(!config(org))return;
  const products=data.products.filter(p=>p.active).length;
  const level=[6,16,31,51,101,251].filter(n=>products>=n).length;
  const snapshot={day:data.period,products,sales:data.sales,goals:0,level};
  try{await send(org,'/city',{snapshot});}catch{ /* Retry at the next observation. */ }
}
