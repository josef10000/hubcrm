import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkExport } from './validate.mjs';
import { encode } from '../data-service/codec.mjs';

test('checks Firestore export scope, malformed fields, duplicates and empty input',async()=>{
  const line = JSON.stringify({path:'organizations/o/products/x',data:encode({obj:{n:42},items:[null,true,NaN]})});
  const verify = lines => checkExport(lines,'firestore','o','products');
  assert.equal((await verify([line])).records,1);
  for(const lines of [[],[line,line],[line.replace('/o/','/other/')],[line.replace('map','unknown')],['{}'],['{']]) {
    await assert.rejects(verify(lines));
  }
});
test('validates exports of raw D1 journey events',async()=>{
  const line = JSON.stringify({org_id:'o',id:'id',site_id:'s',session_key:'k',visitor_key:'v',day:'2026-01-01',
    quota_day:'2026-01-01',daily_limit:20,occurred_at:14,received_at:15,payload:JSON.stringify({kind:'view',productId:'p'})});
  assert.equal((await checkExport([line],'journey_events','o')).records,1);
  await assert.rejects(checkExport([line],'journey_events','other'));
  await assert.rejects(checkExport([line,line],'journey_events','o'));
});

test('double read rejects mismatched contents even when counts match',async()=>{
 const {compareSnapshots}=await import('./compare15.mjs')
 const line=n=>JSON.stringify({path:'organizations/o/products/x',data:encode({n})})
 const compare=b=>compareSnapshots('firestore','o','products',[line(1)],[line(b)])
 assert.equal((await compare(1)).records,1)
 await assert.rejects(compare(2))
})
