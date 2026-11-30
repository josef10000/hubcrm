import { expect, it } from 'vitest';
import { parseStudioSource } from './studioSources';
import { buildStudioGraph } from './studioGraph';
it('validates the projection and drops financial fields', () => {
 const product = parseStudioSource('p',{name:'Produto',price:100,revenue:999});
 expect(product).not.toHaveProperty('price'); expect(product).not.toHaveProperty('revenue');
 expect(parseStudioSource('p',{name:42})).toBeNull();
});
it('links product and ICP automatically while omitting external creative references', () => {
 const product = parseStudioSource('p',{name:'Produto',icpId:'i'})!;
 const icp = parseStudioSource('i',{name:'ICP'})!;
 const nodes = buildStudioGraph({ideas:[],products:[product],icps:[icp],blueprints:[],funnels:[],creatives:[parseStudioSource('external',{origin:'competitor'})!],canvases:[],orgId:'org',standalone:true});
 expect(nodes.find(node=>node.nodeKind==='product')?.relations.some(edge=>edge.id==='studio:icp:i')).toBe(true);
 expect(nodes.some(node=>node.nodeKind==='creative')).toBe(false);
});
