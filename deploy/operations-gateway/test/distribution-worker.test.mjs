import {test} from 'node:test';
import assert from 'node:assert/strict';
import {retryAfter,youtubeAdapter,createDistributionWorker} from '../distribution-worker.mjs';
test('honors retry header values and dates',()=>{assert.equal(retryAfter('90'),90000);assert.equal(retryAfter('Thu, 01 Jan 1970 00:01:00 GMT',0),60000);});
test('YouTube distinguishes unavailable metrics from zero',async()=>{
 const adapter=youtubeAdapter('test',async()=>({ok:true,json:async()=>({items:[{id:'abcdefghijk',statistics:{viewCount:'0'}}]})}));
 const result=await adapter.metrics({publication:{remoteId:'abcdefghijk'}});
 assert.equal(result.views,0);assert.equal(result.likes,null);
});
test('disabled or unconfigured worker makes no claims',async()=>{let calls=0;await createDistributionWorker({enableDistributionMetrics:false},{hub:async()=>calls++}).tick();await createDistributionWorker({enableDistributionMetrics:true},{hub:async()=>calls++}).tick();assert.equal(calls,0);});

test('claims only configured adapters and reports the matching lease',async()=>{
 const calls=[];
 const hub=async(op,payload)=>{calls.push([op,payload]);return op==='worker-distribution-claim'?{publication:{id:'pub',remoteId:'abcdefghijk'},account:{platform:'youtube'},leaseToken:'lease'}:{accepted:true};};
 await createDistributionWorker({enableDistributionMetrics:true,workerId:'worker'},{hub,now:()=>1000,adapters:{youtube:{metrics:async()=>({views:42})}}}).tick();
 assert.deepEqual(calls[0][1].input.platforms,['youtube']);assert.equal(calls[1][1].input.leaseToken,'lease');assert.equal(calls[1][1].input.metrics.views,42);
});
