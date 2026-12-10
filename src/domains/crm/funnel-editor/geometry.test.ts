import { describe, expect, it } from 'vitest';
import type { FunnelNode } from '@/types';
import { calculateConnectionPath, getConnectionMidpoint, getNodeDimensions } from './geometry';
const source: FunnelNode = {id:'from',label:'From',type:'offer',subType:'front_end',x:20,y:40};
const target: FunnelNode = {id:'to',label:'To',type:'page',subType:'checkout',x:500,y:140};
describe('funnel card geometry',()=>{
  it('uses the same fixed dimensions as rendered cards',()=>{
    expect(getNodeDimensions(source.subType)).toEqual({width:248,height:196});
    expect(getNodeDimensions('icp_persona')).toEqual({width:248,height:196});
    expect(getNodeDimensions('sticky_note')).toEqual({width:256,height:220});
    expect(calculateConnectionPath(source,target,'orthogonal')).toBe('M 268 138 L 384 138 L 384 238 L 500 238');
  });
  it('keeps text labels on the forward route and on backwards detours',()=>{
    expect(getConnectionMidpoint(source,target)).toEqual({x:384,y:188});
    expect(getConnectionMidpoint(target,source,'orthogonal')).toEqual({x:384,y:68});
    expect(getConnectionMidpoint(target,source,'bezier')).toEqual({x:384,y:128});
  });
});
