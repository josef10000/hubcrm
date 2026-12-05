import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { createHubClient } from './hub-client.mjs';
import { safeLog } from './config.mjs';

/** Adapters expose verify, publish and reconcile using each provider's official API. */
export function createGrowthWorker(config, { adapters = {}, request = fetch, hub = createHubClient(config, request, 'growth') } = {}) {
  let busy = false, stopped = false, lastVerification = 0;
  const controller = new AbortController();
  async function tick() {
    if(busy || stopped || !config.enableGrowthPublishing || !Object.keys(adapters).length)return;
    busy=true;
    try {
      if(Date.now()-lastVerification>60000) {
        const runtime=await hub('worker-config');
        for(const connection of runtime.connections||[]) {
          const adapter=adapters[connection.channel];
          if(!adapter || typeof adapter.verify!=='function')continue;
          try {
            const verified=await adapter.verify(connection,{signal:controller.signal});
            if(verified.accountId!==connection.accountId)throw new Error('ACCOUNT_MISMATCH');
            await hub('worker-verify',{input:{id:connection.id,accountId:verified.accountId,status:'verified',note:'Conta e permissões verificadas pelo adaptador.'}});
          } catch { await hub('worker-verify',{input:{id:connection.id,accountId:connection.accountId,status:'error',note:'O adaptador não confirmou a conta ou as permissões.'}}); }
        }
        lastVerification=Date.now();
      }
      const {publication:job}=await hub('worker-claim',{input:{channels:Object.keys(adapters)}});
      if(!job)return;
      const adapter=adapters[job.connection.channel];
      if(!adapter || typeof adapter.publish!=='function' || typeof adapter.reconcile!=='function')throw new Error('ADAPTER_REQUIRED');
      const directory=join(config.dataDir,'growth-receipts');await mkdir(directory,{recursive:true,mode:0o700});
      const receiptPath=join(directory,job.id+'.json');
      let receipt;
      try {receipt=JSON.parse(await readFile(receiptPath,'utf8'));}catch { /* No saved receipt yet. */ }
      if(!receipt) {
        // Reconciliation must run before retrying an expired lease to avoid a duplicate remote post.
        const previous=await adapter.reconcile(job,{signal:controller.signal});
        receipt=previous||await adapter.publish(job,{signal:controller.signal});
        if(!receipt?.remoteId || !/^https:\/\//.test(receipt.remoteUrl||''))throw new Error('PROVIDER_RECEIPT_REQUIRED');
        const temporary=receiptPath+'.tmp';await writeFile(temporary,JSON.stringify({remoteId:receipt.remoteId,remoteUrl:receipt.remoteUrl}),{mode:0o600});await rename(temporary,receiptPath);
      }
      await hub('worker-result',{input:{id:job.id,leaseToken:job.leaseToken,status:'published',remoteId:String(receipt.remoteId),remoteUrl:receipt.remoteUrl,error:''}});
    } catch { safeLog('growth_tick_unconfirmed',{code:'GROWTH_RECONCILIATION_REQUIRED'}); }
    finally {busy=false;}
  }
  return {tick,stop(){stopped=true;controller.abort();}};
}
