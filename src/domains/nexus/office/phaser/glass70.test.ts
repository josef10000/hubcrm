import {expect,it} from 'vitest';
import {sharedBench} from './glass70';
import {deskSignature,workstationScreen} from './stationMotion';
import type {OfficeProp} from '../officeModel';

it('connects paired desks only when a closed back wall leaves enough free room',()=>{
  const area={id:'sales',name:'Vendas',x:50,y:30,color:'#fff'};
  const props:OfficeProp[]=[43,57].map((x,i)=>({id:'~desk/sales/'+i,kind:'workstation',x,y:26.2,size:66,name:'Mesa'}));
  expect(sharedBench(area,props)).toMatchObject({x:500,w:106});
  expect(sharedBench({...area,y:65},props.map(p=>({...p,y:61.2})))).toBeUndefined();
  expect(sharedBench(area,[...props,{...props[0],x:50,id:'custom'}])).toBeUndefined();
  expect(sharedBench(area,props.slice(0,1))).toBeUndefined();
});
it('uses different screens at workplace stations',()=>{
  expect(['financeiro','design gráfico','redação','atendimento','desenvolvimento'].map(workstationScreen)).toEqual(['chart','art','text','inbox','code']);
});

it('gives desk owners stable keepsakes and colors based on their entire identity',()=>{
  const signatures=Array.from({length:24},(_,i)=>deskSignature('worker/'+i+'/0'));
  expect(signatures[0]).toEqual(deskSignature('worker/0/0'));
  expect(new Set(signatures.map(a=>a.variant)).size).toBe(6);
  expect(new Set(signatures.map(a=>a.accent)).size).toBeGreaterThan(3);
});
