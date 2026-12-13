import { randomUUID } from 'node:crypto';
import { expect,test } from 'vitest';
import { admin,db } from '../api/_utils/firebase';
import { digitalAssets } from '../api/_growth/assets';
import type { DigitalAsset } from '../src/shared/digitalAssets';

test('assets accept only same-organization products and reject stale concurrent saves',async()=>{
 expect(process.env.FIRESTORE_EMULATOR_HOST).toMatch(/^(localhost|127\.0\.0\.1):\d+$/);
 const app=admin.initializeApp({projectId:'demo-hubcrm-rules'});
 try{
  const org=randomUUID(), other=randomUUID(), uid=randomUUID(), productId='real_product';
  await db.collection('organizations').doc(org).collection('offers').doc(productId).set({name:'Real'});
  await expect(digitalAssets(other,uid,'assets-save',{name:'Conta social',kind:'social',productIds:[productId]})).rejects.toMatchObject({status:400});
  const created=await digitalAssets(org,uid,'assets-save',{name:'Conta social',kind:'social',productIds:[productId]}) as DigitalAsset;
  expect(created.revision).toBe(1);
  const edits=await Promise.allSettled([digitalAssets(org,uid,'assets-save',{...created,name:'Versão A'}),digitalAssets(org,uid,'assets-save',{...created,name:'Versão B'})]);
  expect(edits.filter(result=>result.status==='fulfilled')).toHaveLength(1);
  expect(edits.filter(result=>result.status==='rejected')).toHaveLength(1);
  const listed=await digitalAssets(org,uid,'assets-list',undefined) as unknown as {assets:DigitalAsset[]};
  expect(listed.assets).toHaveLength(1);
  expect(listed.assets[0].productIds).toEqual([productId]);
  expect((await digitalAssets(other,uid,'assets-list',undefined) as unknown as {assets:DigitalAsset[]}).assets).toHaveLength(0);
 }finally{await app.delete();}
});
