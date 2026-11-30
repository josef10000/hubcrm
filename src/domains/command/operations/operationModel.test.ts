import { expect, it } from 'vitest';
import { decisionPatch, launchSteps, safeOperationPath, type ApprovalRequest } from './operationModel';
it('creates independent product checklists without shared state', () => {
 const first = launchSteps('own', 'product'); first[0].done = true;
 expect(launchSteps('own','product').every(step=>!step.done)).toBe(true);
 expect(launchSteps('affiliate','product')[4].title).toContain('afiliação');
});
it('records a decision once and rejects a second decision', () => {
 const request: ApprovalRequest = { id:'a', title:'Página', detail:'Revisar', agentId:'writer', status:'pending', targetPath:'/products', createdAt:1 };
 const patch = decisionPatch(request,'approved','owner','Revisado',42);
 expect(patch).toMatchObject({ decidedBy:'owner', decidedAt:42, status:'approved' });
 expect(()=>decisionPatch({...request,...patch},'rejected','owner','',43)).toThrow();
});
it('only opens local application destinations', () => {
 for (const unsafe of ['https://evil.test','//evil.test','/\\evil.test','javascript:alert(1)']) expect(safeOperationPath(unsafe)).toBe('');
 expect(safeOperationPath('/products?offerId=123')).toBe('/products?offerId=123');
});
