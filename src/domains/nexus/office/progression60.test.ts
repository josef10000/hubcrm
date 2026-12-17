import {describe,it,expect} from 'vitest';
import {level60,saveDay60,storefronts60,facade60,extensions60} from './progression60';
import {loop60} from './cityLoop';
import type {CityProduct60} from './cityTypes60';

describe('Cidade Hub 6.0',()=>{
  it('expands the presentation without changing the editable map',()=>{
    const base=[{id:'base',operationId:'company',floorStyle:'stone' as const,name:'Centro',floorColor:'#333',areas:[]}];
    for(const [i,count] of [6,16,31,51,101,251].entries()){
      const level=level60(count);
      expect(level60(count-1)).toBe(i);
      const additions=extensions60(base,level);
      expect(additions).toHaveLength(i+1);
      const loop=loop60(level);
      const from=loop.middle(additions[i].id);
      expect(loop.nearest(loop.middle('plaza'),from)-from).toBe(500);
    }
    expect(base).toHaveLength(1);
  });
  it('retains achieved districts when a catalog shrinks, with a single observation per day',()=>{
    const row={day:'2027-07-01',products:31,sales:7,goals:1};
    const first=saveDay60([],row);
    expect(saveDay60(first,row)).toBe(first);
    const updated=saveDay60(first,{...row,products:1,sales:undefined});
    expect(updated).toEqual([{...row,products:1,level:3}]);
    const second=saveDay60(updated,{...row,products:0,day:'2027-07-02'});
    expect(second.map(item=>item.level)).toEqual([3,3]);
  });
  it('rotates every active product into a storefront without showing retired products',()=>{
    const products:CityProduct60[]=Array.from({length:260},(_,i)=>({id:String(i),name:'Produto '+i,kind:'physical',active:i<251}));
    const windows=storefronts60(products,6);
    const seen=new Set<string>();
    for(const group of windows)for(let page=0;page<Math.ceil(group.length/3);page++)
      for(const entry of facade60(group,page))if(entry)seen.add(entry.id);
    expect([...seen].sort()).toEqual(products.filter(p=>p.active).map(p=>p.id).sort());
  });
});
