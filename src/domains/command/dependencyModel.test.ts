import { describe, expect, it } from 'vitest';
import type { Offer } from '../../../shared/types';
import { dependenciesFor } from './dependencyModel';
const product = { id:'p1', name:'Produto', productConfig:{ linkedFunnelId:'f1', salesPageUrl:'https://shop.example/p', externalCheckoutUrl:'https://pay.example/p' } } as Offer;
describe('operational dependency relationships', () => {
 it('keeps explicit links distinct from hostname matches and does not link other products', () => {
  const links = dependenciesFor(product, [{id:'s1',name:'Site',productId:'p1',trackingEnabled:false},{id:'s2',name:'Outro',productId:'p2'}], [{id:'a1',name:'Domínio',kind:'domain',url:'https://shop.example',active:false},{id:'a2',name:'Servidor',kind:'server',productIds:['p1'],active:true},{id:'a3',name:'Alheio',kind:'server',productIds:['p2'],active:true}]);
  expect(links.find(link=>link.id==='asset:a1')?.relationship).toBe('domínio correspondente');
  expect(links.find(link=>link.id==='asset:a2')?.relationship).toBe('vínculo cadastrado');
  expect(links.find(link=>link.id==='site:s1')?.attention).toBe('Rastreamento desligado');
  expect(links.some(link=>link.id==='asset:a3'||link.id==='site:s2')).toBe(false);
 });
});
