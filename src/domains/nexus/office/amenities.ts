import type { FloorKit } from './floorKit';
import { animateAmenities, drawAmenities } from './phaser/amenitiesArt';

type Rect=[number,number,number,number];
type Stop=[number,number,string,'up'|'left'|'right',boolean?];
// Keep the same two-pixel grid as the painted scene.
function make(key:string,name:string,color:string,boxes:Rect[],stops:Stop[]):FloorKit {
  return {name,color,
    walls:boxes.map(([x,y,w,h])=>({x:x*2+w,y:y*2+h,w:w*2,h:h*2})),
    stations:stops.map(([x,y,label,facing,seated])=>({x:x*2,y:y*2,label,facing,...(seated?{seated}: {})})),
    draw:ctx=>drawAmenities(ctx,key),
    animate:(g,t,occupied,online)=>animateAmenities(g,key,t,occupied,online),
  };
}
const xs=[72,190,310,428];
const bays=[58,138,362,442];
const corners:Rect[]=[[12,54,26,34],[462,54,26,34],[12,270,26,36],[462,270,26,36]];
const rows=[86,210];
export const amenities:Record<string,FloorKit>={
  cafe:make('cafe','Cafeteria','#ba8057',
    [...corners,[108,42,284,90],[24,160,65,85],[411,160,65,85],[140,204,48,36],[312,204,48,36]],
    [[224,148,'Pedindo café','up'],[271,148,'Espresso','up'],[338,148,'Escolhendo um doce','up'],
    [165,255,'Café','up',true],[335,255,'Café','up',true],[103,206,'Conversando','left'],[397,206,'Conversando','right']]),
  nap:make('nap','Cápsulas de descanso','#657795',
    [...corners,...rows.flatMap(y=>xs.map((x):Rect=>[x-38,y-25,76,56]))],
    rows.flatMap(y=>xs.map((x):Stop=>[x,y+44,'Cochilo','up',true]))),
  servers:make('servers','Data center','#455c74',
    [...bays.flatMap(x=>rows.map((y):Rect=>[x-31,y-28,62,56])),[207,44,86,67],[208,204,84,32]],
    [[250,125,'Monitoramento','up'],[250,250,'Diagnóstico','up'],...rows.flatMap(y=>bays.map((x):Stop=>[x,y+43,'Inspecionando rack','up']))]),
  parking:make('parking','Estacionamento externo','#4c635b',
    [[0,38,500,22],[0,60,26,260],[474,60,26,260],...xs.map((x):Rect=>[x-25,63,50,77]),
      [48,229,50,79],[401,229,50,79],[170,238,28,35],[302,238,28,35]],
    [...xs.map((x,i):Stop=>[x,154,i%2?'Chegando':'Carregando','up']),[74,214,'Estacionando','right'],[426,214,'Estacionando','left'],[212,260,'Validando acesso','left'],[288,260,'Validando acesso','right']]),
};
