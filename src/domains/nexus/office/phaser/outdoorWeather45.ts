import type Phaser from 'phaser';
import type { OfficeSceneState } from './sceneTypes';
import { weatherDynamics } from './sky';
import { outdoorKey } from '../outside45';

const smooth = (v:number) => {
  const k=Math.max(0,Math.min(1,v));
  return k*k*(3-2*k);
};
const mod=(v:number,n:number)=>((v%n)+n)%n;
const gardens=new Set(['zen','garden','petpark','lake','beach','plaza','lookout','terrace','pool']);
const hash=(n:number)=>mod(Math.sin(n*212.3)*763.9,1);

/** Small details at the edge of the scene. The walkable map is never changed by weather. */
export function paintOutdoor(
  g:Phaser.GameObjects.Graphics,state:OfficeSceneState,time:number,stretch:number,daylight:number,shadow:number
){
  g.clear();
  const area=outdoorKey(state.areas);
  if(!area)return;
  const still=state.reducedMotion||!state.animated;
  const t=still?0:time;
  const weather=state.weather;
  const {wind,drift,showers,wetness}=weatherDynamics(weather,Date.now());
  const width=Math.round(1000*stretch);
  const rect=(x:number,y:number,w:number,h:number,color:number,alpha=1)=>{
    g.fillStyle(color,alpha).fillRect(Math.round(x),Math.round(y),w,h);
  };
  const cloud=weather?.clouds??.15;
  const golden=1-Math.abs(daylight*2-1);
  const night=1-smooth((daylight-.12)/.62);
  const wetPavement=area!=='beach'&&area!=='pool'&&area!=='zen';
  if(wetness>0 && wetPavement){
    for(let i=0;i<9;i++){
      const x=(.12+.76*hash(i+20))*width,y=487+Math.round(98*hash(i+4));
      const radius=(18+hash(i+16)*41)*wetness;
      const a=(t/1200+i*.29)%1;
      g.fillStyle(0x15364e,.23*wetness).fillEllipse(x,y,radius,8);
      g.fillStyle(0x9cceda,.36*wetness).fillEllipse(x+2,y-1,radius*.9,5);
      rect(x-radius*.24,y-2,Math.ceil(radius*.29),1,0xefedc1,.65*wetness);
      if(showers>0)g.lineStyle(1,0xe9ffff,(1-a)*.78).strokeEllipse(x,y-1,16*a,6*a);
    }
  }
  if(gardens.has(area)){
    for(let i=0;i<2;i++){
      // Partially cropped trees frame the scene without touching the central entrance.
      const x=i?width-5:5,y=558-i*46;
      const sway=Math.sin(t/880+i*2)*(.7+wind*3)+Math.sin(t/2100)*wind*2+drift*5;
      const bend=shadow*62;
      const strength=daylight*(1-cloud*.78)*.26;
      if(strength>.005){
        g.lineStyle(5,0x102332,strength).lineBetween(x,y,x+bend,y+12);
        g.fillStyle(0x102332,strength).fillEllipse(x+bend,y+15,62,18);
      }
      rect(x-4,y-54,9,55,0x473331);
      rect(x-2,y-48,3,47,0x905742);
      for(let j=0;j<6;j++){
        const u=x+Math.sin(j*5)*15+sway*(.5+.18*j),v=y-47-6*j;
        const base=area==='zen'?0x904859:0x194d47;
        const mid=area==='zen'?0xe8838a:0x39825c;
        const high=area==='zen'?0xffc4ac:0x8eb361;
        rect(u-16,v-10,32,21,base,.9);
        rect(u-12,v-15,24,26,base,.9);
        rect(u-13,v-10,25,13,mid);
        rect(u-9,v-13,20,6,mid);
        rect(u+shadow*6-7,v-11,10,4,high,.9);
        rect(u+shadow*6+4,v-7,6,3,high,.8);
        if(golden>.1)rect(u+shadow*8-6,v-12,13,3,0xffbc70,golden*.45);
      }
      for(let k=0;k<3;k++){
        const d=(t/(6000+k*350)+i*.3+k/3)%1;
        const u=x+(i?-1:1)*(14+57*d)+Math.cos(t/410+k)*5+drift*35*d;
        const v=y-68+92*d;
        rect(u,v,5,3,area==='zen'?0xffbac7:0xe5b44f,Math.sin(Math.PI*d));
        rect(u+2,v-2,3,2,0xf1da89,Math.sin(Math.PI*d));
      }
    }
  }
  if(daylight>.32&&!weather?.rain&&!weather?.storm&&area!=='metro'&&area!=='openCinema'){
    for(let i=0;i<3;i++){
      const p=mod(t/29000+i*.086+.2,1);
      const flyIn=smooth(p/.31),flyOut=smooth((p-.68)/.32);
      const perch=(.25+i*.044)*width;
      const landed=p>=.31&&p<=.68;
      const hop=landed?Math.max(0,Math.sin(t/250+i))**7*5:0;
      const x=-28+(perch+28)*flyIn+(width-perch+28)*flyOut;
      const y=120+(382+i%2*15)*flyIn-366*flyOut-hop;
      const feeding=landed&&Math.sin(t/340+i*4)<-.6;
      const wing=landed?0:Math.round(Math.sin(t/91+i)*5);
      if(landed)g.fillStyle(0x242442,.22).fillEllipse(x,y+hop+2,13,5);
      rect(x-6,y-6,11,7,0x303948);
      rect(x-5,y-6,8,5,0xa3b4be);
      rect(x+2,y-(feeding?4:10),6,6,0x2c5152);
      rect(x+8,y-(feeding?1:7),3,2,0xfad282);
      rect(x-9,y-6+wing,9,3,0x465676);
      rect(x-12,y-7+wing*1.5,5,3,0x232f47);
      if(feeding)rect(x+14,y,2,2,0xf5cb85);
    }
  }
  // Fade lamps on progressively and reflect them in wet ground.
  if(night>.02)for(const x of [46,width-46]){
    const y=578;
    rect(x-2,y-56,4,55,0x21303d);
    rect(x-6,y-63,12,14,0x343642);
    rect(x-4,y-61,8,9,0xffdb8d,night);
    for(let j=1;j<=4;j++){
      g.fillStyle(0xffcc7f,.10*night).fillEllipse(x,y-56,15*j,15*j)
        .fillEllipse(x,y,24*j,8*j);
    }
    if(wetness>0&&wetPavement)
      for(let j=0;j<6;j++)rect(x-7+Math.sin(t/450+j)*3,y+4+j*3,14,2,0xffdd92,night*wetness*.4);
  }
  if(weather?.fog){
    for(let j=0;j<6;j++)rect(0,j*92,width,92,0xd5e0ec,.24-.035*j);
    for(let j=0;j<10;j++){
      const x=mod(t*(drift+.08)*.013+200*j,width+500)-250;
      g.fillStyle(0xc6dae1,.06).fillEllipse(x,145+j%4*90,480,80);
    }
  }
  if(weather?.rain){
    const count=Math.round((42+showers*152)*Math.min(stretch,1.8));
    rect(0,0,width,640,0x244067,.05+showers*.12);
    g.lineStyle(1,0xe2f5ff,.41);
    for(let j=0;j<count;j++){
      const y=mod(261*j+t*(.18+.32*showers+.023*(j%4)),665)-20;
      const x=mod(j*347+y*drift*.32,width);
      const size=6+8*showers;
      g.lineBetween(x,y,x+size*drift*.32,y+size);
    }
  }
}
