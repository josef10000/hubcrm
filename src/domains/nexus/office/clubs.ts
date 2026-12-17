import type { FloorKit } from './floorKit';
import { bowling, rollers, court, shots, studio, band } from './phaser/clubsArt';

const station = (x:number,y:number,label:string) => ({x,y,label,facing:'up' as const});
const wall = (x:number,y:number,w:number,h:number) => ({x,y,w,h});
export const clubs:Record<string,FloorKit> = {
  bowling:{
    name:'Boliche',color:'#553968',walls:[
      wall(498,249,792,342),wall(156,561,216,74),wall(840,561,216,74),
      wall(60,300,60,280),wall(936,300,60,280)
    ],
    stations:[192,396,600,804].map(x=>station(x,456,'Boliche')),
    draw:bowling, animate:rollers
  },
  sport:{
    name:'Quadra poliesportiva',color:'#236969',
    walls:[wall(240,139,144,78),wall(744,133,192,78),
      wall(492,246,12,300),wall(153,564,210,52),wall(831,564,210,52)],
    stations:[station(144,324,'Arremesso'),station(336,384,'Basquete'),
      station(648,384,'Futebol'),station(840,312,'Chute a gol')],
    draw:court,animate:shots
  },
  music:{
    name:'Sala de música',color:'#704655',
    walls:[wall(500,112,1000,72),wall(90,240,80,144),wall(906,240,80,144),
      wall(240,249,152,60),wall(504,203,170,86),wall(756,249,104,58),
      wall(504,334,30,52),wall(174,526,188,92),wall(828,526,188,92)],
    stations:[station(240,300,'Teclado'),station(504,276,'Bateria'),station(756,300,'Sintetizador'),station(504,384,'Vocal')],
    draw:studio,animate:band
  }
};
