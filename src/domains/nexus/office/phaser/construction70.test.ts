import {it,expect} from 'vitest';
import {sample70} from './construction70';

it('renders anonymous customer transitions proportionally with bounded density',()=>{
  const plot={stage:6,visits:120,checkouts:35,sales:7};
  const visits=Array.from({length:120},(_,i)=>sample70(plot,i));
  expect(visits.filter(v=>v?.enters)).toHaveLength(35);
  expect(visits.filter(v=>v?.buys)).toHaveLength(7);
  expect(visits.some(v=>v?.buys&&!v.enters)).toBe(false);
  expect(sample70({...plot,visits:1_000_000},0)?.visitors).toBe(3);
});
it('does not invent visits or purchases without observations',()=>{
  expect(sample70({stage:6},0)).toBeUndefined();
  expect(sample70({stage:5,sales:1},0)).toMatchObject({enters:true,buys:true});
  expect(sample70({stage:5,visits:10},0)).toMatchObject({enters:false,buys:false});
});
