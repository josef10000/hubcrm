import {outdoorKey,streetKeys} from './outside45';
import type { FloorKit } from './floorKit';
import type { OfficeFloor } from './officeModel';
import { paintDistrict, animateDistrict } from './phaser/districtArt';

type Box = [number, number, number, number];
type Spot = [number, number, string, boolean?];
export type District = 'plaza'|'market'|'lake';

function district(key:District,name:string,boxes:Box[],spots:Spot[]):FloorKit {
  return {
    name,color:'#348477',
    walls:[...boxes,...(key==='lake'?[[0,212,49,88],[451,212,49,88]]:[[0,266,145,54],[355,266,145,54]]),[0,130,32,64],[468,130,32,64]].map(([x,y,w,h])=>({x:2*x+w,y:2*y+h,w:2*w,h:2*h})),
    stations:spots.map(([x,y,label,seated])=>({x:2*x,y:2*y,label,seated,facing:seated?'down':'up'})),
    draw:ctx=>paintDistrict(ctx,key),
    animate:(g,t,occupied,_online,elapsed,sky)=>animateDistrict(g,key,t,occupied,elapsed,sky),
  };
}
export const districts = {
  plaza:district('plaza','Praça Central',
    [[0,0,500,106],[50,106,98,21],[350,106,102,30],[207,165,86,46],[32,182,84,24],[389,181,68,27]],
    [[76,140,'Ponto de ônibus'],[123,140,'Esperando o ônibus'],[379,150,'Pedindo café'],[421,150,'Buscando café'],
     [250,226,'Na fonte'],[59,220,'Descanso',true],[94,220,'Na praça',true],[422,222,'Escolhendo livro']]),
  market:district('market','Feira da Estação',
    [[0,0,500,112],[30,112,115,26],[192,112,116,26],[355,112,115,26],[48,192,103,45],[349,192,103,45]],
    [[68,152,'Comprando frutas'],[229,152,'Escolhendo pão'],[399,152,'Escolhendo flores'],[113,152,'Comprando legumes'],
     [274,152,'Pedindo café'],[442,152,'Buscando flores'],[100,251,'Lanche',true],[400,251,'Café',true]]),
  lake:district('lake','Parque do Lago',
    [[0,0,500,126],[0,126,160,51],[340,126,160,51],[37,223,91,24],[373,223,91,24],[212,194,76,23]],
    [[208,142,'Observando os patos'],[289,142,'No píer'],[87,192,'À beira do lago'],[413,192,'Observando peixes'],
     [233,232,'Piquenique'],[269,232,'Lanche'],[83,261,'Lendo',true],[418,261,'Descanso',true]]),
};
export type Route = 'city'|'inside';
export function outside(floor:OfficeFloor){
  return Boolean(outdoorKey(floor.areas));
}
export function itinerary(floors:OfficeFloor[],route:Route){
  const deck=floors.filter(f=>outside(f)===(route==='city'));
  if(route==='inside')return deck;
  const rank=(f:OfficeFloor)=>streetKeys.findIndex(key=>key===outdoorKey(f.areas));
  return deck.sort((a,b)=>(rank(a)<0?4:rank(a))-(rank(b)<0?4:rank(b)));
}
