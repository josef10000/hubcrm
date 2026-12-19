import type { OfficeArea, OfficeFloor, OfficeProp, OfficePropKind, OfficeRoomKind } from './officeModel';
import { fitFurniture } from './furnitureLayout';

export const venues = {
  terrace: ['Terraço', 'Café panorâmico', '#c79666', 'oak'],
  library: ['Biblioteca', 'Leitura e pesquisa', '#a5825b', 'walnut'],
  studio: ['Estúdio de gravação', 'Podcasts e produção sonora', '#665981', 'carpet'],
  garden: ['Jardim', 'Pausa entre plantas', '#8aaa72', 'sage'],
  cinema: ['Cinema', 'Sessões de filmes', '#534053', 'carpet'],
  spa: ['Vestiário', 'Banho e higiene após o treino', '#6e9ca3', 'stone'],
} as const;
export type Venue = keyof typeof venues;
export const venueIds = Object.keys(venues) as Venue[];
export function venueOf(area?: OfficeArea) {
  return venueIds.find(key => area?.id.startsWith('life-' + key + '-'));
}
function venueKind(key:Venue):OfficeRoomKind {
  if(key==='spa')return 'kitchen';
  if(key==='cinema')return 'presentation';
  if(key==='studio'||key==='library')return 'team-office';
  return 'lounge';
}
export const venueTemplates = venueIds.map(id => ({
  id, name: venues[id][0], purpose: venues[id][1], areas: [{name:venues[id][0],kind:venueKind(id),color:venues[id][2]}],
}));

export function lifeFloor(operationId:string,key:Venue,id:string='life-'+key):OfficeFloor {
  if(key==='cinema'){
    const [name,purpose,floorColor,floorStyle]=venues.cinema;
    return {id,name,purpose,floorColor,floorStyle,operationId,
      areas:[{id:'life-cinema-'+id+'-auditorium',name:'Sala de cinema',x:50,y:50,color:floorColor,kind:'presentation',openPlan:true}],
      props:[{id:'life-cinema-'+id+'-lift',kind:'elevator',name:'Elevador',x:50,y:93,size:86}]};
  }
  return buildVenue(operationId,key,id,false);
}

function buildVenue(operationId:string,key:Venue,id:string,legacy:boolean):OfficeFloor {
  const [name,purpose,floorColor,floorStyle]=venues[key];
  const areas:OfficeArea[]=[];
  const props:OfficeProp[]=[];
  const prefix='life-'+key+'-'+id+'-';
  function room(title:string, kind:OfficeRoomKind, x:number, y:number, open=false) {
    areas.push({id:prefix+areas.length,name:title,kind,x,y,color:floorColor,...(open||key==="garden"||key==="terrace"?{openPlan:true}:{})});
    return (kind:OfficePropKind,name:string,dx:number,dy:number,size:number) => {
      props.push({id:prefix+kind+props.length,kind,name,x:x+dx,y:y+dy,size});
    };
  }
  const blocks = key==='garden' ? [19,50,81] : [27,73];
  for(const [i,x] of blocks.entries()){
    const y=34;
    if(key==='cinema'){
      const add=room(i?'Curtas':'Longas','presentation',x,y);
      add('whiteboard','Tela de projeção',0,-1,84);
      for(const dx of [-9,9]) add('chair','Poltrona',dx,6,50);
    }else if(key==='spa'){
      const add=room(i?'Duchas B':'Duchas A','kitchen',x,y);
       add('fridge','Ducha privativa',-8,0,58);
      add('kitchen-counter','Lavatório',0,3,76);
    }else if(key==='studio'){
      const add=room(i?'Voz':'Podcast','team-office',x,y);
      add('workstation','Mesa de gravação',0,1,136);
      add('plant','Samambaia',-13,1,54);
      add('bookshelf','Acervo',13,1,48);
    }else if(key==='library'){
      const add=room(i?'Literatura':'Pesquisa','team-office',x,y);
      for(const dx of [-12,0,12])add('bookshelf','Livros',dx,0,78);
    }else{
      const add=room(key==='garden'?['Orquídeas','Bonsais','Samambaias'][i]:i?'Solário':'Mirante','lounge',x,y);
      add('sofa','Banco',0,-2,106);
      for(const dx of [-10,10])add('plant','Jardineira',dx,1,62);
      add('coffee-table','Mesa de apoio',0,6,48);
    }
  }
  if(legacy){
    for(const x of (key==='studio'||key==='cinema'?[28,72]:[50])){
      const add=room(x===72?'Café':'Descanso','lounge',x,72);
      add('sofa','Sofá',0,-2.5,106);
      add('coffee-table','Mesa de apoio',0,5,48);
      for(const dx of [-9,9])add(key==='library'?'bookshelf':'plant',key==='library'?'Livros':'Vaso',dx,1,44);
    }
  }else if(key==='studio'){
    const add=room('Ilha de edição','team-office',50,72,true);
    for(const dx of [-9,9])add('workstation','Edição de áudio',dx,0,112);
    add('bookshelf','Mesa de mixagem',0,0,46);
  }else if(key==='library'){
    const add=room('Leitura','team-office',50,72,true);
    for(const dx of [-11,11]){
      add('bookshelf','Livros',dx,0,64);
      add('chair','Cadeira de leitura',dx/2,4,40);
    }
  }else if(key==='cinema'){
    const add=room('Bilheteria','bay',50,72,true);
    add('desk','Bilheteria',0,0,105);
    for(const dx of [-10,10])add('plant','Palmeira',dx,0,52);
  }
  props.push({id:prefix+'lift',kind:'elevator',name:'Elevador',x:93,y:93,size:86});
  return {id,name,purpose,floorColor,floorStyle,operationId,areas,props:fitFurniture(areas,props)};
}

export function installLifeFloors(floors: OfficeFloor[], operationId: string) {
  const missing = venueIds.filter(key => !floors.some(f =>
    f.operationId === operationId && venueOf(f.areas[0]) === key));
  return missing.length ? [...floors, ...missing.map(key =>
    lifeFloor(operationId, key, 'life-' + key + '-' + operationId))] : floors;
}

// Only upgrade the original generated annexes. Keep edited rooms and furniture intact.
export function upgradeVenue(floor:OfficeFloor,agents:readonly {areaId?:string}[]=[]):OfficeFloor {
  const key=venueOf(floor.areas[0]);
  const legacy=floor.areas.some(a=>a.name==='Descanso');
  if(!key||!floor.props||(!legacy&&!(key==='cinema'&&floor.areas.length===3)))return floor;
  const next=lifeFloor(floor.operationId,key,floor.id);
  const count=key==='cinema'?0:key==='garden'?3:2;
  const previous=buildVenue(floor.operationId,key,floor.id,legacy);
  const same=(a:object,b:object)=>Object.entries(a).every(([k,v])=>Reflect.get(b,k)===v)
    &&Object.entries(b).every(([k,v])=>Reflect.get(a,k)===v);
  const matches=(items:object[],expected:object[])=>items.length===expected.length&&items.every((a,i)=>same(a,expected[i]));
  if(!matches(floor.areas,previous.areas)||!matches(floor.props,previous.props!))return floor;
  if(agents.some(agent=>previous.areas.slice(count).some(a=>a.id===agent.areaId)))return floor;
  return {...floor,areas:next.areas,props:next.props};
}
