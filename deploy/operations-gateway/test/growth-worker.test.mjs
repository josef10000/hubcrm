import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createGrowthWorker} from '../growth-worker.mjs';
test('requires explicit activation and an adapter before claiming a publication',async()=>{let calls=0;await createGrowthWorker({enableGrowthPublishing:false},{hub:async()=>{calls++;}}).tick();assert.equal(calls,0);await createGrowthWorker({enableGrowthPublishing:true},{hub:async()=>{calls++;}}).tick();assert.equal(calls,0);});
test('saves the remote receipt before reporting and reconciles a repeated claim without publishing again',async()=>{
  const directory=await mkdtemp(join(tmpdir(),'growth-worker-'));let publishes=0,reports=0;
  const id='a'.repeat(64),job={id,connection:{channel:'instagram'},leaseToken:'lease'};
  const hub=async(op)=>{if(op==='worker-config')return {connections:[]};if(op==='worker-claim')return {publication:job};if(op==='worker-result'){reports++;if(reports===1)throw new Error('network');return {accepted:true};}};
  const worker=createGrowthWorker({enableGrowthPublishing:true,dataDir:directory},{hub,adapters:{instagram:{reconcile:async()=>null,publish:async()=>{publishes++;return {remoteId:'remote',remoteUrl:'https://instagram.test/post'};}}}});
  try{await worker.tick();await worker.tick();assert.equal(publishes,1);assert.equal(reports,2);}finally{worker.stop();await rm(directory,{recursive:true,force:true});}
});
