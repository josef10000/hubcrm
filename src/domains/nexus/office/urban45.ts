import type {FloorKit} from './floorKit';
import {paintUrban, animateUrban} from './phaser/urbanArt45';

export type UrbanKey='openCinema'|'trucks'|'track'|'metro';
type Rect=[number,number,number,number];
type Stop=[number,number,string,boolean?];
function venue(key:UrbanKey,name:string,color:string,rects:Rect[],stops:Stop[]):FloorKit{
  return {name,color,
    walls:rects.map(([x,y,w,h])=>({x:x*2+w,y:y*2+h,w:w*2,h:h*2})),
    stations:stops.map(([x,y,label,seated])=>({x:x*2,y:y*2,label,seated,facing:'up'})),
    draw:c=>paintUrban(c,key),
    animate:(g,t,occupied,_online,elapsed,sky)=>animateUrban(g,key,t,occupied,elapsed,sky),
  };
}

// Arc-length parameterization keeps the running pace constant around both bends.
export function trackPoint(index:number,elapsedMs:number){
  const r=126+24*index,arc=Math.PI*r;
  const d=(70+index*80+Math.max(0,elapsedMs)*(.083+.006*index))%(800+2*arc);
  if(d<400)return {x:700-d,y:360+r,facing:'left' as const};
  if(d<400+arc){
    const a=(d-400)/r;
    return {x:300-r*Math.sin(a),y:360+r*Math.cos(a),facing:a<.67?'left' as const:a>2.47?'right' as const:'up' as const};
  }
  if(d<800+arc)return {x:300+d-400-arc,y:360-r,facing:'right' as const};
  const a=(d-800-arc)/r;
  return {x:700+r*Math.sin(a),y:360-r*Math.cos(a),facing:a<.67?'right' as const:a>2.47?'left' as const:'down' as const};
}
export {trucksOpen} from './phaser/urbanArt45';
export const urban45:Record<string,FloorKit>={
  openCinema:venue('openCinema','Cinema ao ar livre','#495977',
    [[144,8,212,110],[48,69,50,66],[402,69,50,66],[18,217,65,42],[418,217,64,42]],
    [[159,168,'Assistindo',true],[219,168,'Assistindo',true],[280,168,'Assistindo',true],[340,168,'Assistindo',true],
     [187,222,'Assistindo',true],[312,222,'Assistindo',true],[72,150,'Escolhendo sessão'],[451,276,'Pipoca']]),
  trucks:venue('trucks','Alameda dos food trucks','#d38557',
    [[16,35,135,85],[183,35,135,85],[350,35,135,85],[51,193,92,39],[357,193,92,39],[205,190,90,31]],
    [[66,136,'Pedindo lanche'],[233,136,'Pedindo café'],[400,136,'Pedindo sorvete'],[96,247,'Lanche',true],
     [403,247,'Sorvete',true],[249,237,'Café',true]]),
  track:venue('track','Pista de corrida','#b35b44',
    [[155,141,50,28],[298,140,45,26]],
    [...[0,1,2,3].map((_,i):Stop=>{const p=trackPoint(i,0);return [p.x/2,p.y/2,'Corrida'];}),
      [179,184,'Hidratação'],[322,181,'Alongamento']]),
  metro:venue('metro','Estação de metrô','#3d738c',
    [[0,0,500,151],[34,214,77,28],[389,214,77,28],[142,198,41,44],[316,198,41,44]],
    [[83,169,'Aguardando trem'],[194,169,'Embarque'],[304,169,'Aguardando trem'],[414,169,'Embarque'],
     [161,257,'Bilhete'],[336,257,'Recarga'],[71,257,'Descanso',true],[427,257,'Descanso',true]]),
};
