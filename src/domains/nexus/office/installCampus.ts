import {campusFloor,campusKeys,campusOf} from './campus';
import {isMuseum,museumFloor} from './museumFloor';
import type {OfficeFloor} from './officeModel';

// Stable IDs let two first-time viewers converge on the same plan.
export function installCampus(floors:OfficeFloor[], id:string) {
  const existing=floors.filter(f=>f.operationId===id);
  const additions=campusKeys.filter(key=>!existing.some(f=>campusOf(f.areas)===key))
    .map(key=>campusFloor(id,key,'campus-'+key+'-'+id));
  if(!existing.some(f=>isMuseum(f.areas)))additions.push(museumFloor(id,'museum-'+id));
  if(!additions.length)return floors;
  const at=floors.findIndex(f=>f.operationId===id);
  const bottom=additions.filter(f=>['garage','reception'].includes(campusOf(f.areas)??'')).reverse();
  const upper=additions.filter(f=>!bottom.includes(f)).sort((a,b)=>Number(campusOf(a.areas)==='pool')-Number(campusOf(b.areas)==='pool'));
  return [...floors.slice(0,at),...bottom,...floors.slice(at),...upper];
}
