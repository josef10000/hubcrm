import {test} from 'node:test';
import assert from 'node:assert/strict';
import {backupHealth} from '../backup-health.mjs';

test('registro de backup exige arquivo vazio recente e sem data futura', async()=>{
 const now=1e12;
 const read=async(age,size=0)=>(await backupHealth(now,async()=>({mtimeMs:now-age,isFile:()=>true,size}))).status;
 assert.equal(await read(0),'ready');
 assert.equal(await read(26*3600000),'error');
 assert.equal(await read(-1),'error');
 assert.equal(await read(0,10),'error');
 assert.equal((await backupHealth(now,async()=>{throw Object.assign(Error(),{code:'ENOENT'})})).status,'unknown');
});
