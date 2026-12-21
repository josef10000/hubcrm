import {projection, reelSeconds} from './matinee';
import type {FloorKit} from '../floorKit';

const rows=[306,380,454,528];
const columns=[160,212,264,316,368,420,580,632,684,736,788,840];
const seats=rows.flatMap((y,row)=>columns.map((x,i)=>({x,y:y+Math.abs(i-5.5)*2-5,row})));
const ink='#100f20',gold='#f6bd63';
function auditorium(c:CanvasRenderingContext2D){
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  const frame=(x:number,y:number,w:number,h:number,color:string)=>{
    r(x,y,w,h,ink);r(x+2,y+2,w-4,h-4,color);
  };
  r(0,0,1000,640,'#21172c');
  for(let y=218;y<640;y+=10)for(let x=0;x<1000;x+=12)
    r(x+(y%20?4:0),y,3,2,'#412435');
  for(const x of [52,500,948]){
    r(x-39,232,78,408,'#602039');
    for(const side of [-1,1]){
      r(x+side*35,232,2,408,'#be834a');
      for(let y=246;y<630;y+=37){
        r(x+side*32-4,y-2,9,7,'#f8883528');r(x+side*32-2,y,5,2,'#ffce75');
      }
    }
  }
  // Velvet folds, gold ropes and illuminated aisle edges frame one wide screen.
  for(const side of [-1,1])for(let i=0;i<15;i++){
    const x=side===1?i*13:987-i*13;
    const h=242-Math.round(i*i*.35);
    r(x,0,13,h,'#430f2a');r(x+2,0,8,h-3,'#7e1835');
    r(x+3,0,3,h-4,'#b43542');r(x,Math.round(h*.63),13,5,gold);
    r(x,h-3,13,2,'#c38552');
  }
  frame(180,12,640,222,'#c79a63');frame(185,17,630,212,'#171329');
  r(196,26,608,194,'#271e54');
  for(let i=0;i<98;i++)r(196,26+i*2,608,2,'rgb('+(32+i*2)+','+(28+i)+','+(92+i*.4)+')');
  for(let i=1;i<132;i++)r(196+i*97%602,29+i*43%94,2,2,'#ffe9c7');
  const stretch=(c.getTransform?.().a||1);
  c.save();c.translate(572,108);c.scale(1/stretch,1);
  for(let j=-33;j<=33;j++){
    const w=Math.round(Math.sqrt(1090-j*j));
    r(-w,j,w*2,1,j<0?'#fff0b9':'#ffbc7c');
  }
  c.restore();
  for(let i=0;i<3;i++)for(let x=196;x<804;x+=4){
    const y=137+23*i+Math.sin(x/56+i)*19+Math.sin(x/23+i)*7+Math.cos(x/9)*3;
    r(x,y,4,220-Math.round(y),['#814563','#482f5c','#211d40'][i]);
  }
  r(122,232,756,12,ink);r(134,234,732,2,'#965b51');
  for(let i=0;i<16;i++)r(144+i*47,239,5,2,gold);
  for(const x of [118,852])for(const y of [44,143]){
    frame(x,y,32,60,'#32263a');
    for(const offset of [15,41]){
      r(x+5,y+offset-10,22,21,'#100f1c');r(x+9,y+offset-6,14,13,'#45344a');
      r(x+13,y+offset-2,6,5,ink);
    }
  }
  for(const {x,y,row} of seats){
    c.save();c.translate(x,y);c.scale(Math.max(.72,1/stretch),1);
    r(-21,13,46,9,'#0c08199a');
    frame(-18,-16,36,32,'#791934');r(-14,-14,28,11,'#bc3748');
    r(-12,-13,24,2,'#ee6560');
    for(const dx of [-21,15]){
      frame(dx,-9,7,23,'#72364a');r(dx+2,-6,3,3,ink);r(dx+1,9,5,2,gold);
    }
    frame(-17,0,34,18,row%2?'#842037':'#99233d');
    r(-13,2,26,2,'#ea5357');r(-13,13,26,3,'#55142b');
    r(-4,7,8,3,'#dfa961');c.restore();
  }
  for(const x of [155,545]){r(x,578,300,2,'#805042');r(x,582,300,3,ink);}
}

export const cinema80:FloorKit={
  name:'Cinema',color:'#421c32',draw:auditorium,
  walls:[{x:500,y:120,w:1000,h:240},...seats.map(({x,y})=>({x,y:y+12,w:42,h:12}))],
  stations:seats.map(({x,y})=>({x,y:y-6,label:'Assistindo',facing:'up',seated:true})),
  animate(g,t,occupied){
    // Original landscape loop. Both film and light freeze under reduced motion.
    const phase=(t/(reelSeconds*1000))%1;
    for(let i=0;i<6;i++){
      const x=Math.round(210+((phase*593+i*101)%593));
      const y=Math.round(56+i*9+Math.sin(phase*12.566+i)*4);
      g.fillStyle(0xffddb5,.44).fillRect(x-11,y,12,2).fillRect(x+1,y-2,7,2);
    }
    const x=220+phase*552,y=87+Math.sin(phase*Math.PI*2)*22;
    g.fillStyle(0xffebcb).fillRect(x-8,y,17,3).fillRect(x-3,y-4,5,10)
      .fillStyle(0xffdda7,.4).fillRect(x-22,y,14,2);
    const glow = projection(g,t,occupied);
    for(let i=0;i<8;i++){
      g.fillStyle(glow,(.055+.006*Math.sin(t/800))*(1-i/8))
        .fillRect(197-i*9,244+i*13,606+i*18,13);
    }
  },
};
