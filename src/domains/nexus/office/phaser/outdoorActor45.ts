import type Phaser from 'phaser';
import type {Appearance,Pose} from '../../officeArt/art/api';

export function outdoorAttire(look:Appearance,temperature:number|undefined,rain:boolean){
  look.lanyard=null;
  if(rain || (temperature??22)<17){
    look.topStyle=rain?'jacket':'hoodie';
    look.bottomStyle='pants';
    if(look.accessory==='none' && !rain)look.accessory='beanie';
  }else if((temperature??22)>=26){
    look.topStyle='tshirt';
    if(look.accessory==='none')look.accessory='cap';
  }
}

export function outdoorPose(label:string):Pose|undefined{
  switch(label){
    case 'Fotografando':case 'Jogando bola':case 'Observando os patos':return 'raise_hand';
    case 'Treino de salto':case 'Pulando ondas':return 'cheer';
    case 'Alongamento':return 'stretch';
    case 'Hidratação':case 'Água de coco':return 'drink';
    case 'Aguardando trem':case 'Na fila':return 'stand';
  }
}

export function outdoorGesture(g:Phaser.GameObjects.Graphics,x:number,y:number,look:number,
  rain:boolean,phase:number,label?:string,walking=false){
  const r=(dx:number,dy:number,w:number,h:number,color:number)=>
    g.fillStyle(color).fillRect(Math.round(x+dx),Math.round(y+dy),w,h);
  if(rain){
    const fabric=[0xb54351,0x227483,0xb68137,0x54558c][Math.abs(look)%4];
    const bob=walking?Math.round(Math.sin(phase/120)):0;
    r(10,-42+bob,2,28,0x253140);r(11,-41+bob,1,24,0xecd5af);
    for(let k=0;k<8;k++){
      const half=24-Math.round(k*k*.32),dy=-33+bob-2*k;
      r(-half,dy,half*2,2,0x262e45);
      r(-half+2,dy,half*2-4,2,fabric);
      r(-half/2,dy,half,2,0xffd79b);
    }
    r(-1,-51+bob,3,4,0x273448);
  }
  if(label==='Fotografando'||label==='Na ponte'){
    r(6,-28,10,7,0x292536);r(8,-30,4,2,0xc1dae6);
    r(9,-26,5,4,0x66bed7);
    if(phase>0&&phase%5200>2450&&phase%5200<2600){
      r(16,-30,6,2,0xfff6cf);r(18,-32,2,6,0xfff6cf);
    }
  }
}
