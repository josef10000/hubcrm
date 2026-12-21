import type {OfficeArea,OfficeFloor,OfficeProp,OfficePropKind} from './officeModel';
import type {Obstacle} from './officeNavigation';

export const campusKeys=['reception','atrium','pool','garage'] as const;
export type CampusKey=typeof campusKeys[number];
export const campusNames:Record<CampusKey,string>={
  reception:'Recepção',atrium:'Átrio e jardim de inverno',pool:'Piscina na cobertura',garage:'Garagem subterrânea'
};
const palettes = {
  reception:['#bb9164','stone','Recepção e espera'],
  atrium:['#65967d','sage','Passarela de vidro e jardim de inverno'],
  pool:['#37b6bd','oak','Solário e descanso na cobertura'],
  garage:['#819097','stone','Estacionamento e recarga'],
} as const;
export function campusOf(areas:OfficeArea[]) {
  return campusKeys.find(k=>areas.some(a=>a.id.startsWith('campus-'+k+'-')));
}

// The painter uses these exact rectangles for structural features and cutaways.
export type Box = readonly [number,number,number,number];
export const cutaways:Record<CampusKey,Box[]> = {
  reception:[[0,76,92,168],[910,76,90,44],[0,476,268,164],[268,540,92,100],[678,574,322,66]],
  atrium:[[0,76,120,102],[886,76,114,42],[0,496,166,144],[166,570,172,70],[822,516,178,124]],
  pool:[[0,76,74,100],[846,76,154,112],[0,540,312,100],[714,476,286,164],[642,556,72,84]],
  garage:[[0,76,54,250],[944,76,56,130],[0,436,106,204],[722,554,278,86]],
};
export const fixed:Record<CampusKey,Box[]> = {
  reception:[[172,176,248,64],[172,126,52,50],[354,354,22,68],[490,354,22,68],[626,354,22,68],[712,306,152,116],[102,322,80,68]],
  atrium:[[302,152,396,134],[302,378,396,116],[108,232,74,62],[818,322,76,86]],
  pool:[[146,136,456,244],[736,290,102,88],[104,444,96,74]],
  garage:[[132,148,82,148],[246,148,82,148],[474,148,82,148],[702,148,82,148],[816,148,82,148],[182,464,84,152],[296,464,84,152],[926,216,46,80],[774,448,170,42]],
};
const box=([x,y,w,h]:Box):Obstacle=>({x:x+w/2,y:y+h/2,w,h});
export const receptionPosts=[
  {x:269,y:174,guard:false},{x:377,y:174,guard:false},
  {x:320,y:392,guard:true},{x:674,y:392,guard:true}
] as const;
export function campusWalls(key:CampusKey):Obstacle[] {
  const personnel:Box[]=key==='reception'?receptionPosts.map(({x,y})=>[x-13,y-12,26,22]):[];
  return [...cutaways[key], ...fixed[key], ...personnel, ...(key==='garage' ? [[0,76,1000,56] as const] : [])].map(box);
}

export function fitCampus(key:CampusKey, props:OfficeProp[]) {
  const occupied=[...campusWalls(key),box([420,540,160,100])];
  return props.filter(p=>{
    if(p.hidden||p.kind==='elevator'||p.kind==='stairs')return true;
    const x=p.x*10,y=p.y*6.4;
    const w=Math.max(p.size*.75,16), h=Math.min(54,w*.7);
    const b=(p.rotation??0)%180?{x,y,w:h,h:w}:{x,y,w,h};
    if(x-b.w/2<8||x+b.w/2>992||y-b.h/2<84||y+b.h/2>632||
      occupied.some(o=>Math.abs(o.x-x)<(o.w+b.w)/2+4&&Math.abs(o.y-y)<(o.h+b.h)/2+4))return false;
    occupied.push(b);
    return true;
  });
}
export function campusFloor(operationId:string,key:CampusKey,id:string):OfficeFloor {
  const [floorColor,floorStyle,purpose]=palettes[key];
  const prefix='campus-'+key+'-'+id+'-';
  const areas:OfficeArea[]=[], props:OfficeProp[]=[];
  const zone=(name:string,x:number,y:number)=>areas.push({
    id:prefix+areas.length,name,x:x/10,y:y/6.4,color:floorColor,kind:areas.length?'bay':'lounge',openPlan:true
  });
  const add=(kind:OfficePropKind,name:string,x:number,y:number,size:number)=>props.push({
    id:prefix+kind+'-'+props.length,kind,name,x:x/10,y:y/6.4,size
  });
  const seats=(x:number,y:number)=>{
    add('sofa','Banco',x,y,126);
    add('coffee-table','Mesa de apoio',x,y+66,62);
    add('pouf','Pufe',x+94,y+46,50);
  };
  if(key==='reception'){
    zone('Espera',670,196);zone('Balcão',316,270);zone('Fonte',778,470);
    seats(672,164);
    add('plant','Palmeira',572,144,68);
    add('plant','Palmeira',858,164,68);
    add('bookshelf','Revistas',206,416,66);
  }else if(key==='atrium'){
    zone('Leitura',196,360);zone('Passarela',508,334);zone('Mirante',790,238);
    seats(156,338);
    add('bookshelf','Guia botânico',226,230,68);
    add('sofa','Banco do mirante',778,178,130);
    add('plant','Samambaia',874,186,70);
    add('plant','Costela-de-adão',748,458,64);
  }else if(key==='pool'){
    zone('Solário',724,226);zone('Deque',404,466);
    seats(706,166);
    add('sofa','Espreguiçadeira',298,472,134);
    add('sofa','Espreguiçadeira',468,472,134);
    add('plant','Coqueiro',648,436,74);
    add('fridge','Bebidas',912,264,62);
  }else{
    zone('Espera',644,464);zone('Recarga',864,344);
    seats(648,448);
    add('whiteboard','Rotas e horários',106,222,44);
  }
  add('elevator','Elevador',500,594,86);
  return {id,operationId,name:campusNames[key],purpose,floorColor,floorStyle,areas,props:fitCampus(key,props)};
}
