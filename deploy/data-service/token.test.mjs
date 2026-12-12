import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sign,verify,documentPath} from './token.mjs';
const secret='test-secret-longer-than-32-characters';
test('scoped short lived tokens reject tampering and expired credentials',()=>{
 const token=sign('org-a',secret);assert.equal(verify(token,secret),'org-a');
 assert.throws(()=>verify(token+'x',secret));assert.throws(()=>verify(sign('org-a',secret,-1),secret));
});
test('path access cannot escape the token organization',()=>{
 assert.equal(documentPath('organizations/org-a/distributionAccounts/one','org-a').id,'one');
 for(const path of ['organizations/org-b/distributionAccounts/one','organizations/org-a/../one','organizations/org-a/distributionAccounts'])assert.throws(()=>documentPath(path,'org-a'));
});
