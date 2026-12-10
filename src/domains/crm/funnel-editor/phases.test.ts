import { describe, expect, it } from 'vitest';
import type { FunnelBlueprint, FunnelNode } from '@/types';
import { organizeFunnelPhases } from './phases';
import { getNodeDimensions } from './geometry';
const node = (id:string,type:FunnelNode['type'],subType:FunnelNode['subType']):FunnelNode => ({id,type,subType,label:id,x:0,y:0});
describe('journey phase layout',()=>{
 it('keeps each card inside its phase without overlapping the next row',()=>{
  const initial={id:'f',orgId:'org',title:'Funil',category:'custom',status:'draft',nodes:[node('t1','traffic','tiktok'),node('t2','traffic','youtube'),node('p','offer','front_end'),node('d','cs','digital_delivery'),node('r','cs','nps_survey')],connections:[],frames:[]} as FunnelBlueprint;
  const result=organizeFunnelPhases(initial);
  expect(result.frames?.map(frame=>frame.title)).toEqual(['Atrair','Converter','Entregar','Reter']);
  const traffic=result.nodes.filter(item=>item.type==='traffic');
  expect(traffic[1].y-traffic[0].y).toBeGreaterThan(getNodeDimensions(traffic[0].subType).height);
  expect(initial.nodes[0]).toMatchObject({x:0,y:0});
  for(const item of result.nodes){
   const frame=result.frames!.find(frame=>item.x>=frame.x&&item.x+getNodeDimensions(item.subType).width<=frame.x+frame.width&&item.y>=frame.y&&item.y+getNodeDimensions(item.subType).height<=frame.y+frame.height);
   expect(frame).toBeDefined();
  }
  expect(organizeFunnelPhases(result)).toEqual(result);
 });
 it('preserves manually created frames and all connections',()=>{
  const frame={id:'manual',title:'Minha área',x:0,y:0,width:300,height:300,color:'slate' as const};
  const initial={id:'f',orgId:'org',title:'F',category:'custom',status:'draft',nodes:[node('p','offer','front_end')],connections:[],frames:[frame]} as FunnelBlueprint;
  expect(organizeFunnelPhases(initial).frames).toContainEqual(frame);
 });
});
