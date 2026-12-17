import type { FloorKit } from './floorKit';
import { paintNature, animateNature } from './phaser/natureArt45';

export type NatureKey = 'zen'|'lookout'|'beach'|'petpark';
type Box = [number, number, number, number];
type Place = [number, number, string, boolean?, ('up'|'down'|'left'|'right')?];

function venue(key:NatureKey,name:string,color:string,blocks:Box[],places:Place[]):FloorKit {
  return {
    name,color,
    walls:blocks.map(([x,y,w,h])=>({x:x*2+w,y:y*2+h,w:w*2,h:h*2})),
    stations:places.map(([x,y,label,seated,facing])=>({x:x*2,y:y*2,label,seated,facing:facing??(seated?'down':'up')})),
    draw:c=>paintNature(c,key),
    animate:(g,t,occupied,_online,elapsed,sky)=>animateNature(g,key,t,occupied,elapsed,sky),
  };
}

export const nature45:Record<string,FloorKit>={
  zen:venue('zen','Jardim japonês','#579575',
    [[0,0,500,60],[0,78,45,64],[455,78,45,64],[0,230,62,90],[436,230,64,90],
      [62,84,150,95],[288,84,150,95],[109,230,60,18],[331,230,60,18],
      [189,206,17,19],[294,206,17,19]],
    [[142,194,'Alimentando carpas'],[358,194,'Alimentando carpas'],[237,127,'Na ponte',false,'left'],[263,154,'Na ponte',false,'right'],
      [138,261,'Meditando',true],[362,261,'Meditando',true]]),
  lookout:venue('lookout','Mirante das Colinas','#54709e',
    [[0,0,500,136],[0,136,46,76],[454,136,46,76],[58,229,64,20],[378,229,64,20],
      ...[92,194,306,408].map((x):Box=>[x-9,137,18,25])],
    [[92,175,'Telescópio'],[194,175,'Buscando estrelas'],[306,175,'Telescópio'],[408,175,'Observando o horizonte'],
      [250,150,'Fotografando'],[90,262,'Lendo',true],[410,262,'Contemplando',true]]),
  beach:venue('beach','Clube da Praia','#278eac',
    [[0,0,500,107],[0,118,43,63],[457,118,43,63],[0,257,59,63],[441,257,59,63],
      [59,155,84,47],[357,155,84,47],[214,171,72,28],[76,250,44,15],[380,250,44,15]],
    [[82,216,'Banho de sol',true],[122,216,'Descanso',true],[378,216,'Banho de sol',true],[418,216,'Descanso',true],
      [250,213,'Castelo de areia'],[186,121,'Pulando ondas'],[314,121,'Pulando ondas'],[98,278,'Água de coco'],[402,278,'Água de coco']]),
  petpark:venue('petpark','Parque dos pets','#75a455',
    [[0,0,500,67],[0,62,48,82],[452,62,48,82],[64,84,124,60],[312,84,124,60],
      [210,108,80,24],[0,230,52,90],[448,230,52,90],[95,216,67,20],[338,216,67,20]],
    [[126,158,'Jogando bola'],[374,158,'Treino de salto'],[250,146,'Adestramento'],[128,249,'Carinho',true],[372,249,'Carinho',true]]),
};
