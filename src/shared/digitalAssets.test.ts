import { describe,it,expect } from 'vitest';
import { assetInput } from './digitalAssets';
const base={name:'Blog da empresa',kind:'domain',url:'https://example.com',provider:'',ownerNote:'',productIds:['product_1'],renewalAt:0,active:true,archived:false,notes:'',revision:0};
describe('digital asset input',()=>{
 it('accepts a product relation and optional renewal',()=>{expect(assetInput.parse(base).productIds).toEqual(['product_1']);});
 it('rejects external origin schemes, malformed product ids and too many links',()=>{
  expect(assetInput.safeParse({...base,url:'javascript:alert(1)'}).success).toBe(false);
  expect(assetInput.safeParse({...base,productIds:['other-org/id']}).success).toBe(false);
  expect(assetInput.safeParse({...base,productIds:Array.from({length:31},(_,i)=>String(i))}).success).toBe(false);
 });
});
