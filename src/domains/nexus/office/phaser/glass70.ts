import type {Obstacle} from '../officeNavigation';
import type {OfficeArea,OfficeProp} from '../officeModel';
import type Phaser from 'phaser';

// Placed over the exact wall segments used by the path finder. No invisible
// dividers in the walking lanes, no duplicate exterior views in internal rooms.
export function glassWall(g:Phaser.GameObjects.Graphics,width:number,kind:string){
  const trim=kind==='finance'?0xf6c387:kind==='content'?0xf4aa8f:0x99cec9;
  const ink=0x223144;
  const panels=Math.max(1,Math.round(width/44));
  g.fillStyle(0x182534,.32).fillRect(0,6,width,5)
    .fillStyle(ink).fillRect(0,0,width,8)
    .fillStyle(0x48636b).fillRect(1,1,width-2,4)
    .fillStyle(trim).fillRect(1,1,width-2,1);
  for(let i=0;i<panels;i++){
    const x=Math.round(width*i/panels);
    const span=Math.round(width*(i+1)/panels)-x;
    g.fillStyle(0x224856,.24).fillRect(x,-26,span,26)
      .fillStyle(0x9ddedf,.21).fillRect(x+1,-25,span-2,24)
      .fillStyle(0xd0ffff,.62).fillRect(x+1,-25,span-2,2);
    // Etched safety bands and crisp, stepped reflections in the glass.
    for(let k=0;k<11 && k*2+9<span;k++){
      g.fillStyle(0xfffddf,.22).fillRect(x+4+k*2,-4-k*2,4,2);
      if(k*2+18<span)g.fillStyle(0xdcffff,.3).fillRect(x+13+k*2,-4-k*2,2,2);
    }
    g.fillStyle(0xe0fff8,.65).fillRect(x,-12,span,2).fillRect(x,-9,span,1);
    g.fillStyle(ink).fillRect(x,-28,3,29).fillRect(x+span-2,-28,2,29)
      .fillStyle(trim).fillRect(x+1,-25,1,25);
    if(span>19)g.fillStyle(0xf4e6bb,.92).fillRect(x+6,-16,3,3);
  }
  g.fillStyle(ink).fillRect(0,-34,width,8)
    .fillStyle(0x54727a).fillRect(1,-33,width-2,5)
    .fillStyle(trim).fillRect(1,-33,width-2,2)
    .fillStyle(0xe4fff9,.6).fillRect(1,-33,width-2,1)
    .fillStyle(ink,.22).fillRect(1,-26,width-2,4);
}

/** Join only paired projected workstations along a closed back wall.
 * Lower suites keep a full central corridor to the rear entrance. */
export function sharedBench(area:OfficeArea,props:OfficeProp[]):Obstacle|undefined{
  if(area.openPlan||area.y*6.4>=355)return;
  const pair=props.filter(p=>p.kind==='workstation' && !p.hidden &&
    p.id.startsWith('~desk/'+area.id+'/') && !p.rotation);
  if(pair.length!==2)return;
  const [a,b]=pair;
  const x=(a.x+b.x)*5,y=a.y*6.4-3;
  const w=Math.abs(a.x-b.x)*10-34;
  if(w<18||w>122||Math.abs(a.y-b.y)>.4||Math.abs(x-area.x*10)>6)return;
  if(props.some(p=>!p.hidden&&!pair.includes(p)&&
    Math.abs(p.x*10-x)<w/2+p.size*.4 && Math.abs(p.y*6.4-y)<8+p.size*.25))return;
  return {x,y,w,h:12};
}
export function drawBench(g:Phaser.GameObjects.Graphics,span:number){
  const x=-Math.round(span/2);
  g.fillStyle(0x1c2735,.4).fillRect(x+3,4,span,6)
    .fillStyle(0x372a30).fillRect(x,-7,span,15)
    .fillStyle(0x8f5541).fillRect(x+1,-6,span-2,12)
    .fillStyle(0xd89b60).fillRect(x+1,-6,span-2,9)
    .fillStyle(0xffdda1).fillRect(x+1,-6,span-2,1);
  // Brass joint and a shared stack of folders on the back edge.
  g.fillStyle(0x2d3845).fillRect(-8,-8,16,10)
    .fillStyle(0x57918c).fillRect(-7,-7,14,6)
    .fillStyle(0xffefb2).fillRect(-5,-6,8,2);
  if(span>=64)for(const sign of [-1,1]){
    g.fillStyle(0x4d3640).fillRect(sign*21-2,-5,4,8)
      .fillStyle(0xdab372).fillRect(sign*21-1,-4,2,5);
  }
}

// Solid walls show the top plane above the recessed panel and a deep plinth.
export function solidWall(g:Phaser.GameObjects.Graphics,width:number,kind:string) {
  const stone = kind==='kitchen';
  const cap = stone ? 0xf3f0d7 : 0xf1c692;
  const face = stone ? 0x668484 : kind==='game' ? 0x63516f : 0x925945;
  const ink = 0x291f30;
  g.fillStyle(ink).fillRect(0,-29,width,37)
    .fillStyle(face).fillRect(2,-21,width-4,24)
    .fillStyle(cap).fillRect(1,-28,width-2,6)
    .fillStyle(0xfff8de).fillRect(1,-28,width-2,2)
    .fillStyle(ink,.32).fillRect(2,-21,width-4,4)
    .fillStyle(0x56393e).fillRect(1,0,width-2,5)
    .fillStyle(cap,.62).fillRect(2,0,width-4,1);
  const cells=Math.max(1,Math.round(width/30));
  for(let i=0;i<cells;i++){
    const x=Math.round(width*i/cells);
    const w=Math.round(width*(i+1)/cells)-x;
    g.fillStyle(ink,.5).fillRect(x,-28,1,28)
      .fillStyle(ink,.32).fillRect(x+3,-16,w-6,13)
      .fillStyle(face).fillRect(x+4,-14,w-8,10)
      .fillStyle(cap,.5).fillRect(x+4,-5,w-8,1);
  }
}
