import {mediaStudios} from "./mediaStudios";
import {places17} from './world12/places17';
import {campus14} from "./world12/campus14";
import {viewerKits} from './world12/venueArt';
import {cinema80} from './phaser/cinema80';
import type Phaser from 'phaser';
import type {Obstacle} from './officeNavigation';
import type {OfficeArea,OfficeFloor} from './officeModel';
import {districts} from './city';
import {nature45} from './nature45';
import {urban45} from './urban45';
import {clubs} from './clubs';
import {amenities} from './amenities';
import {discovery} from './discovery';

export type FloorKit={
  name:string;color:string;walls:Obstacle[];
  stations:{x:number;y:number;label:string;facing:'left'|'right'|'up'|'down';seated?:boolean}[];
  draw:(ctx:CanvasRenderingContext2D)=>void;
  animate:(g:Phaser.GameObjects.Graphics,t:number,occupied:Set<number>,online?:boolean,elapsed?:ReadonlyMap<number,number>,sky?:{daylight:number;rain:boolean;fog:boolean})=>void;
};
export const kits:Record<string,FloorKit>={...mediaStudios,...clubs,...amenities,...discovery,...districts,...nature45,...urban45,...campus14,...places17};
export const kitKeys=Object.keys(kits);
// The auditorium replaces an existing life venue. Never auto-install a second copy.
kits.cinema=cinema80;
// The standalone tour can render these venues without installing them in existing offices.
Object.assign(kits,viewerKits);
const areaKeys=[...kitKeys,...Object.keys(viewerKits)];
export const kitKey=(areas:OfficeArea[])=>areas[0]?.id.startsWith('life-cinema-')&&areas[0].id.endsWith('-auditorium')?'cinema':areaKeys.find(key=>areas[0]?.id.startsWith('club-'+key+'-'));
export function kitFloor(key:string,operationId:string,id:string):OfficeFloor{
  const kit=kits[key];
  return {id,operationId,name:kit.name,purpose:kit.stations.map(s=>s.label).filter((v,i,a)=>a.indexOf(v)===i).join(' · '),
    floorStyle:'stone',floorColor:kit.color,
    areas:[{id:'club-'+key+'-'+id,name:kit.name,kind:'bay',color:kit.color,x:50,y:50,openPlan:true}],
    props:[{kind:'elevator',id:id+'-lift',x:50,y:93,size:86,name:'Elevador'}]};
}
export function installClubs(floors:OfficeFloor[],id:string,keys=kitKeys){
  const missing=keys.filter(key=>!floors.some(f=>f.operationId===id&&kitKey(f.areas)===key));
  const result=[...floors];
  for(const key of missing){
    const floor=kitFloor(key,id,'club-'+key+'-'+id);
    const roof=result.findIndex(f=>f.operationId===id&&f.areas[0]?.id.startsWith('campus-pool-'));
    result.splice(key==='parking'?0:Object.hasOwn(districts,key)?result.filter(f=>f.operationId===id && Object.hasOwn(districts,kitKey(f.areas)??'')).length:roof<0?result.length:roof,0,floor);
  }
  return result;
}
