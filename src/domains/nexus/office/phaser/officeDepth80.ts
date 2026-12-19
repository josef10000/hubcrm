import type Phaser from 'phaser';
import type { OfficePropKind } from '../officeModel';

// Same multiplier for furniture, feet, and the 32 x 48 sprite. Extra width
// in a panorama is circulation space rather than extra furniture.
export const roomScale=(stretch:number)=>Math.min(1.18,Math.sqrt(stretch));

export function propGeometry(kind:OfficePropKind, width:number,height:number,sideways:boolean){
  const w=sideways?height:width;
  const h=sideways?width:height;
  const narrow=kind==='plant'||kind==='chair';
  // The cursor, navigation and saved anchor all stay at the centre of the
  // object. Only its physical front edge controls the draw order.
  const lip=Math.min(18,h*(narrow ? .36 : .26));
  return {w,h,lip,contactWidth:w*(narrow ? .46 : .78)};
}

export function paintContact(
  g:Phaser.GameObjects.Graphics,x:number,y:number,width:number,rounded:boolean,
){
  g.fillStyle(0x191426,.16).fillEllipse(x,y,width+6,7)
    .fillStyle(0x180e21,.27).fillEllipse(x,y,width,4);
  if(!rounded)for(const side of [-1,1]){
    g.fillStyle(0x170e21,.36).fillEllipse(x+side*width*.45,y,6,3);
  }
}

export function footShadow(
  g:Phaser.GameObjects.Graphics,x:number,y:number,scale:number,light:number,
  sun:number,stride:number,moving:boolean,seated:boolean,
){
  const step=moving?Math.sin(stride*Math.PI/16):0;
  // The cast lobe follows the same solar vector as desks. Contact patches
  // alternate between the weight-bearing foot and the swinging foot.
  if(light>.03){
    g.fillStyle(0x151226,.11*light).fillEllipse(x+sun*7*scale,y+3,26*scale,9*scale);
  }
  g.fillStyle(0x141327,.16).fillEllipse(x,y-1,24*scale,7*scale);
  if(!seated)for(const side of [-1,1]){
    const load=(1+side*step)/2;
    g.fillStyle(0x110e1d,.12+.32*load)
      .fillEllipse(x+side*4*scale,y-1+side*step,scale*(5+3*load),3);
  }
}

// A passing foot may disappear behind an object. Only dissolve tall scenery
// that actually intersects the face, including narrow rotated props.
export function faceHidden(dx:number,feet:number,faceHeight:number,w:number,h:number){
  return feet<0 && feet-faceHeight> -h/2 && Math.abs(dx)<w/2+4;
}
