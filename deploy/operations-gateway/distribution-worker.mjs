import {pathToFileURL} from 'node:url';
import {readConfig,safeLog} from './config.mjs';
import {createHubClient} from './hub-client.mjs';

export function retryAfter(value, now=Date.now()) {
 const seconds=Number(value);
 return Math.min(86400000,Math.max(1000,Number.isFinite(seconds)&&value!==null?seconds*1000:Date.parse(value)-now||60000));
}
export function youtubeAdapter(key,request=fetch){
 return {async metrics(job,{signal}={}){
   const id=job.publication?.remoteId||job.remoteId;
   if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))throw new Error('VIDEO_ID_INVALID');
   const url=new URL('https://www.googleapis.com/youtube/v3/videos');
   url.search=new URLSearchParams({part:'statistics',id,key}).toString();
   const response=await request(url,{signal,redirect:'error'});
   if(!response.ok){const error=new Error(response.status===401||response.status===403?'YOUTUBE_ACCESS_DENIED':response.status===404?'VIDEO_UNAVAILABLE':'YOUTUBE_REQUEST_FAILED');error.retryMs=retryAfter(response.headers.get('Retry-After'));throw error;}
   const body=await response.json();const stats=body.items?.find(item=>item.id===id)?.statistics;
   if(!stats)throw new Error('VIDEO_UNAVAILABLE');
   const number=value=>value===undefined?null:Number.isSafeInteger(Number(value))&&Number(value)>=0?Number(value):null;
   return {views:number(stats.viewCount),likes:number(stats.likeCount),comments:number(stats.commentCount),shares:null,clicks:null,followers:null,watchSeconds:null};
 }};
}
export function createDistributionWorker(config,{adapters={},hub=createHubClient(config,fetch,'growth'),now=Date.now}={}){
 let busy=false,stopped=false,next=0;const abort=new AbortController();
 return {async tick(){
   if(busy||stopped||!config.enableDistributionMetrics||now()<next||!Object.keys(adapters).length)return;
   busy=true;
   try{
     const result=await hub('worker-distribution-claim',{input:{workerId:config.workerId,platforms:Object.keys(adapters)}});
     const job=result;
     if(!job)return;
     const platform=job.account?.platform;
     const adapter=adapters[platform];
     if(!adapter)throw new Error('ADAPTER_UNAVAILABLE');
     let metrics,status='ok',error='';
     try {metrics=await adapter.metrics(job,{signal:abort.signal});}
     catch(e){status='failed';error='METRICS_COLLECTION_FAILED';next=now()+Math.max(60000,e.retryMs||60000);}
     await hub('worker-distribution-metrics',{input:{id:job.publication.id,leaseToken:job.leaseToken,observedAt:now(),remoteId:job.publication.remoteId,status,...(metrics?{metrics}:{}),error}});
   }catch{next=now()+60000;safeLog('distribution_unconfirmed',{code:'METRICS_RETRY_PENDING'});}
   finally{busy=false;}
 },stop(){stopped=true;abort.abort();}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const config={...readConfig(),enableDistributionMetrics:process.env.HUB_ENABLE_DISTRIBUTION_METRICS==='true'};
 const adapters=process.env.YOUTUBE_DATA_API_KEY?{youtube:youtubeAdapter(process.env.YOUTUBE_DATA_API_KEY)}:{};
 if(process.env.HUB_METRICS_ADAPTER_MODULE){
   const custom=await import(pathToFileURL(process.env.HUB_METRICS_ADAPTER_MODULE).href);
   Object.assign(adapters,custom.adapters);
 }
 const worker=createDistributionWorker(config,{adapters});
 const timer=setInterval(()=>void worker.tick(),config.pollMs);
 for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{clearInterval(timer);worker.stop();});
 await worker.tick();
}
