import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moduleScope,inScope} from './scope.mjs';
test('scoped imports include descendants but reject other tenants and sibling modules',()=>{
 const scope=moduleScope(['org1','funnels']);
 assert.ok(inScope('organizations/org1/funnels/id/versions/v1',scope));
 for(const path of ['organizations/org2/funnels/id','organizations/org1/funnels_archive/id','organizations/org1/funnels/../ideas/id','profiles/org1'])
  assert.equal(inScope(path,scope),false);
 assert.throws(()=>moduleScope(['org1']));
 assert.throws(()=>moduleScope(['org1','../profiles']));
 assert.ok(inScope('profiles/org1',moduleScope([])));
});
