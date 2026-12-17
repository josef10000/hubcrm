import type { FloorKit } from './floorKit';
import { drawDiscovery, animatePets, animateSky } from './phaser/discoveryArt';

export const discovery:Record<string,FloorKit>={
  pets:{
    name:'Clube dos pets',color:'#8ab87d',
    walls:[
      {x:500,y:123,w:1000,h:94},
      {x:500,y:269,w:136,h:114},
      {x:44,y:336,w:88,h:356},{x:956,y:336,w:88,h:356},
      {x:186,y:456,w:92,h:28},{x:814,y:456,w:92,h:28},
      {x:155,y:604,w:310,h:72},{x:845,y:604,w:310,h:72},
    ],
    stations:[
      {x:240,y:338,facing:'up',label:'Jogando a bolinha'},
      {x:760,y:338,facing:'up',label:'Brincando com o gato'},
      {x:186,y:508,facing:'up',label:'Cuidando do cão'},
      {x:814,y:508,facing:'up',label:'Alimentando o gato'},
    ],
    draw:ctx=>drawDiscovery(ctx,false), animate:animatePets,
  },
  observatory:{
    name:'Observatório',color:'#38436c',
    walls:[
      {x:500,y:148,w:1000,h:144},
      ...[230,500,770].map(x=>({x,y:304,w:114,h:90})),
      ...[154,846].map(x=>({x,y:511,w:176,h:78})),
      {x:45,y:346,w:90,h:252},{x:955,y:346,w:90,h:252},
    ],
    stations:[230,500,770].map((x,i)=>({x,y:386,facing:'up',label:['Observando estrelas','Explorando a Lua','Observando planetas'][i]})),
    draw:ctx=>drawDiscovery(ctx,true), animate:animateSky,
  }
};
