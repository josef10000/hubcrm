import test from 'node:test'
import assert from 'node:assert/strict'
import {preflight} from './preflight30.mjs'
test('checks 20k contact records and reports dangling offers without exposing data',async()=>{
 const rows=Array.from({length:20000},(_,i)=>JSON.stringify({path:'mail28Brands/a/items/'+i,data:{kind:'contact',status:i%2?'revoked':'pending'}}))
 rows.push(JSON.stringify({path:'mail28Brands/a',data:{org:'o',productIds:['a']}}))
 assert.deepEqual(await preflight(rows),{documents:20001,brands:1,contacts:20000,blocked:10000,missingProducts:1})
 await assert.rejects(preflight([rows[0],rows[0]]))
 await assert.rejects(preflight([rows[0]],'organizations/o/orders'))
})
