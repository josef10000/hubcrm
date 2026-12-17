import type {CityProduct60} from './cityTypes60';
import type {OfficeFloor} from './officeModel';

export const expansion60=[6,16,31,51,101,251];
export const districts60=['Distrito comercial','Centro empresarial','Distrito criativo','Distrito tecnológico','Distrito logístico','Centro financeiro'];
export const categories60={physical:'Loja física',digital:'Produto digital',saas:'Software',blog:'Redação',affiliate:'Agência comercial',course:'Centro educacional'};
export type Snapshot60={day:string;products:number;sales?:number;goals:number;level:number};
export function level60(count:number){return expansion60.filter(n=>count>=n).length;}
export function saveDay60(history:Snapshot60[],row:Omit<Snapshot60,'level'>){
  const prev=history.at(-1);
  const level=Math.max(prev?.level??0,level60(row.products));
  const day={...row,level};
  if(prev?.day===row.day && row.sales===undefined)day.sales=prev.sales;
  if(prev&&JSON.stringify(day)===JSON.stringify(prev))return history;
  return [...(prev?.day===row.day?history.slice(0,-1):history),day].slice(-1095);
}
export function loadHistory60(key:string):Snapshot60[]{
  try{
    const rows:unknown=JSON.parse(localStorage.getItem(key)??'[]');
    if(!Array.isArray(rows))return [];
    return rows.filter(r=>r&&typeof r.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.day)&&
      [r.level,r.goals,r.products,r.sales??0].every(v=>Number.isSafeInteger(v)&&v>=0)&&r.level<=6).slice(-1095);
  }catch{return [];}
}
// Virtual stops exist only in the presentation deck, never in user layouts.
export function extensions60(floors:OfficeFloor[],level:number):OfficeFloor[]{
  const first=floors[0];
  if(!first)return [];
  return districts60.slice(0,level).map((name,i)=>({
    name,id:'district60-'+i,areas:[],floorColor:'#35796a',operationId:first.operationId,floorStyle:'stone',
  }));
}
const home={physical:0,digital:2,saas:3,blog:2,affiliate:1,course:2};
export function storefronts60(products:CityProduct60[],level:number){
  const rows:CityProduct60[][]=Array.from({length:Math.max(1,level)},()=>[]);
  const ordered=products.filter(p=>p.active).sort((a,b)=>a.id.localeCompare(b.id));
  for(const product of ordered){
    let district=home[product.kind];
    if(district>=level)district=0;
    if(rows[district].length>=3){
      const empty=rows.findIndex(group=>group.length<3);
      if(empty!==-1)district=empty;
    }
    rows[district].push(product);
  }
  return rows;
}
export function facade60(products:CityProduct60[],page:number){
  return [0,1,2].map(i=>products[(page*3+i)%(Math.ceil(products.length/3)*3)]);
}
