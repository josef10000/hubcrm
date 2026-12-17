import type {OfficeArea,OfficeFloor} from './officeModel';
export const newPlaces=['zen','lookout','beach','petpark','openCinema','trucks','track','metro'] as const;
export const streetKeys=['plaza','market','lake','parking'] as const;
const openKeys=[...streetKeys,...newPlaces,'sport'];
export function outdoorKey(areas:OfficeArea[]):string|undefined{
  const id=areas[0]?.id??'';
  if(id.startsWith('campus-pool-'))return 'pool';
  if(id.startsWith('life-garden-'))return 'garden';
  if(id.startsWith('life-terrace-'))return 'terrace';
  return openKeys.find(key=>id.startsWith('club-'+key+'-'));
}
export function openSpaces(floors:OfficeFloor[],id:string){
  return floors.map(f=>f.operationId===id&&outdoorKey(f.areas)&&f.areas.some(a=>!a.openPlan)
    ?{...f,areas:f.areas.map(a=>({...a,openPlan:true}))}:f);
}
