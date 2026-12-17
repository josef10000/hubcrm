import type {OfficeArea,OfficeFloor} from './officeModel';
import type {Obstacle} from './officeNavigation';

export const isMuseum=(areas:OfficeArea[])=>areas[0]?.id.startsWith('museum-');
export function museumFloor(operationId:string,id:string):OfficeFloor{
  return {id,operationId,name:'Museu do Hub',purpose:'Galeria de marcos, produtos e conquistas',floorColor:'#b49774',floorStyle:'walnut',
    areas:[{id:'museum-'+id,name:'Galeria de conquistas',kind:'presentation',openPlan:true,x:50,y:46,color:'#ceab6b'}],
    props:[{id:id+'-lift',kind:'elevator',name:'Elevador',x:50,y:94,size:86}]};
}
export const exhibits=[
  [500,192,'Primeira venda'],[337,221,'Mil'],[663,221,'Dez mil'],[183,267,'Cem mil'],[817,267,'Um milhão'],
  [274,405,'Produtos'],[424,450,'Equipe'],[576,450,'Campanhas'],[726,405,'História']
] as const;
export const museumWalls:Obstacle[]=[
  ...exhibits.map(([x,y])=>({x,y,w:96,h:48})),
  ...[1,-1].flatMap(dir=>[
    {x:500+dir*423,y:123,w:154,h:98},
    {x:500+dir*466,y:264,w:68,h:184},
    {x:500+dir*416,y:419,w:168,h:126},
    {x:500+dir*360,y:561,w:280,h:158}
  ])
];
