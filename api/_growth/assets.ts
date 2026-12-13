import { randomBytes } from 'node:crypto';
import { db } from '../_utils/firebase.js';
import { orgRef } from '../_operations/store.js';
import { OperationsError, parseInput } from '../_operations/errors.js';
import { assetInput } from '../../src/shared/digitalAssets.js';

export async function digitalAssets(org:string,uid:string,op:string,raw:unknown){
  const collection=orgRef(org).collection('digitalAssets');
  if(op==='assets-list'){
    const snap=await collection.orderBy('updatedAt','desc').limit(201).get();
    return {assets:snap.docs.slice(0,200).map(doc=>({id:doc.id,...doc.data()})),partial:snap.size>200};
  }
  const input=parseInput(assetInput,raw);
  const id=input.id || randomBytes(12).toString('base64url');
  const ref=collection.doc(id);
  return db.runTransaction(async tx=>{
    const existing=(await tx.get(ref)).data();
    if(input.productIds.length){
      const productSnaps=await Promise.all(input.productIds.map(productId=>tx.get(orgRef(org).collection('offers').doc(productId))));
      if(productSnaps.some(snap=>!snap.exists)) throw new OperationsError(400,'asset_product','Um produto vinculado não existe nesta organização.');
    }
    if((existing?.revision??0)!==input.revision || (input.id&&!existing)) throw new OperationsError(409,'asset_conflict','O ativo mudou. Atualize a lista antes de salvar.');
    const now=Date.now();
    const saved={...input,id,revision:input.revision+1,createdAt:existing?.createdAt??now,updatedAt:now};
    tx.set(ref,saved);
    tx.create(orgRef(org).collection('enterpriseAudit').doc(),{title:'Ativo digital · '+input.name,at:now,actor:uid,status:input.archived?'arquivado':'atualizado'});
    return saved;
  });
}
