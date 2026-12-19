import {lots,parks,expansion,localLight} from './layout';
import {building} from './buildings';
import {tower,towerLive} from './tower';
import {park,parkLive} from './parks';
import {movement} from './movement';
import type {Conditions} from '../phaser/sky';
import type {CityVisual60} from '../cityTypes60';

type Pen=CanvasRenderingContext2D;
export type Scene={season?:string;celebration?:string;weather?:Conditions;visual:CityVisual60;working:number;sales:number;agents:number;physicalSales:number;niches:number;products:number};
function layer(){
  const el=document.createElement('canvas');el.width=1920;el.height=1080;
  const c=el.getContext('2d')!;c.translate(960,558);return c;
}
function diamond(c:Pen,x:number,y:number,w:number,color:string){
  c.fillStyle=color;c.beginPath();c.moveTo(x-w,y);c.lineTo(x,y-.51*w);c.lineTo(x+w,y);c.lineTo(x,y+.51*w);c.fill();
}
function ocean(c:Pen,night:number,hour:number){
  const dark=night>.52;
  const water=c.createLinearGradient(0,-540,0,540);
  water.addColorStop(0,dark?'#071a39':'#31668a');water.addColorStop(.5,dark?'#103555':'#339cae');water.addColorStop(1,dark?'#0b213d':'#1b7797');
  c.fillStyle=water;c.fillRect(-960,-558,1920,1080);
  for(let k=0;k<4100;k++){
    c.fillStyle=k%3?'#d3fbff16':'#00375420';c.fillRect((k*347)%1920-960,k*k*13%1079-558,2+k%21,1+k%2);
  }
  for(const side of [-1,1]){
    // Rocky islands, a lighthouse and a small timber pier.
    c.save();c.translate(side*785,-399);
    for(let k=0;k<9;k++){
      const x=45*Math.sin(k*4),y=16*Math.cos(k*4);
      diamond(c,x,y+5,57,'#193952');diamond(c,x,y,56,dark?'#3c5661':'#c69c66');
    }
    diamond(c,0,-2,82,dark?'#244358':'#7fb768');
    for(let i=0;i<24;i++){
      const u=Math.round(Math.sin(i*31)*48),v=Math.round(Math.cos(i*5)*13);
      if(Math.abs(u)<17)continue;
      c.fillStyle=dark?'#11293a':'#25514d';c.fillRect(u,v-11,6,14);
      diamond(c,u+3,v-10,10,dark?'#194951':'#278356');diamond(c,u+3,v-15,7,dark?'#406251':'#8dc964');
    }
    for(let k=0;k<64;k++){
      const w=13-Math.floor(k/12);
      c.fillStyle=k%26<12?'#ce4637':'#f6eadd';c.fillRect(-w,-k,w*2,1);
      c.fillStyle='#10234161';c.fillRect(2,-k,w-2,1);
    }
    c.fillStyle='#163446';c.fillRect(-12,-66,24,4);c.fillRect(-7,-78,14,13);
    c.fillStyle='#ffe086';c.fillRect(-5,-76,10,9);
    diamond(c,0,-79,12,'#ee7247');
    if(dark){
      const glow=c.createRadialGradient(0,-71,1,0,-71,40);
      glow.addColorStop(0,'#ffe18adc');glow.addColorStop(1,'#febe3000');
      c.fillStyle=glow;c.fillRect(-40,-111,80,80);
    }
    c.restore();
    // Railway viaduct across the bay, spanning the waterfront.
    c.save();c.translate(side*450,268);c.transform(side,-.51,0,1,0,0);
    for(let x=12;x<560;x+=46){
      c.fillStyle='#1730438c';c.fillRect(x,2,11,22);
      c.fillStyle='#96a0ae';c.fillRect(x,0,7,20);
    }
    c.fillStyle='#233549';c.fillRect(0,-9,550,19);
    c.fillStyle='#b8b8ab';for(const y of [-7,3])c.fillRect(0,y,550,2);
    c.restore();
  }
  for(let depth=18;depth>=0;depth-=3)diamond(c,0,depth,904,depth>12?'#172332':depth>5?'#45606c':'#a4a993');
  diamond(c,0,0,900,dark?'#18283e':'#455260');
  for(const side of [-1,1]){
    c.fillStyle='#bdb9a1';c.fillRect(side*450-10,223,20,47);
    c.fillStyle='#283849';c.fillRect(side*450-7,225,14,43);
  }
  for(const {x,y,seed} of lots){
    diamond(c,x,y,81,dark?'#536980':'#e7dcc5');diamond(c,x,y,76,dark?'#32455c':'#b1ac9e');
    for(const d of [-1,1]){
      c.save();c.translate(x+d*50,y+25.5);c.transform(d,-.51,1,.51,0,0);
      c.fillStyle='#fff0c692';for(let u=-23;u<=24;u+=16)c.fillRect(u,-1,7,1);
      c.fillStyle='#f8f4ea9c';for(let u=32;u<40;u+=2)c.fillRect(u,-7,1,14);
      c.restore();
    }
    c.fillStyle='#121a3638';c.beginPath();c.moveTo(x-54,y);c.lineTo(x+(hour<12?-85:85),y-32-seed%8);c.lineTo(x+45,y-4);c.fill();
  }
}
function works(c:Pen,t:number,stage:number){
  diamond(c,0,0,66,'#a98866');
  for(let k=0;k<=stage;k++)diamond(c,0,-k*6,36,k===stage?'#b7b9c1':'#535664');
  c.fillStyle='#ffb73a';c.fillRect(-27,-60,5,64);c.fillRect(-44,-60,72,4);
  const x=7+Math.sin(t*.5)*18;
  c.fillStyle='#303143';c.fillRect(x,-56,1,18+Math.sin(t)*8);c.fillRect(x-4,-38+Math.sin(t)*8,9,5);
  for(let i=0;i<3;i++){const u=Math.sin(t+i)*17;c.fillStyle='#20334b';c.fillRect(u,12+i*3,4,6);c.fillStyle='#ffd359';c.fillRect(u,10+i*3,4,3);}
}
export function createScene(){
  const base=layer(),art=layer(),logo=new Image();
  logo.src='/hub-central.svg';
  let signature='',previous=-1,arrival=0,physical=-1,dispatch=-100;
  return (c:Pen,s:Scene,now:number,t:number,still:boolean)=>{
    const {visual:v,working,weather:w}=s;
    const {hour,night,gold}=localLight(now,w);
    const recent=(at?:number)=>at!==undefined&&Math.abs(now-at)<18000;
    const celebrate=!!s.celebration||recent(v.events.goal)||recent(v.events.sale)||recent(v.events.record)||recent(v.events.launch);
    const stages=expansion.map((_,i)=>i<v.level?Math.min(...(v.plots?.[i]?.map(p=>p.stage)??[]),6):-1);
    const key=[Math.floor(hour),night,v.level,working,celebrate,logo.naturalWidth,...stages].join('/');
    if(key!==signature){
      signature=key;ocean(base,night,hour);art.clearRect(-960,-558,1920,1080);
      for(const {x,y,kind,seed} of lots){
        const k=expansion.indexOf(seed),stage=stages[k];
        art.save();art.translate(x,y);
        if(stage>=0&&stage<6)diamond(art,0,0,72,'#c2ac83');
        else if(stage===6)building(art,['mall','office','studio','tech','warehouse','bank'][k],seed,night,hour,v.level);
        else if(kind==='hq')tower(art,night,v.level,working,celebrate,logo);
        else if(parks.has(kind))park(art,kind,seed,night);
        else building(art,kind,seed,night,hour,v.level);
        art.restore();
      }
    }
    if(physical>=0&&s.physicalSales>physical)dispatch=t;
    physical=s.physicalSales;
    if(previous>=0&&s.agents>previous)arrival=t;
    previous=s.agents;
    c.drawImage(base.canvas,-960,-558);
    for(let i=0;i<100;i++){
      c.fillStyle='#fcfff952';c.fillRect(Math.sin(t*.3+i)*30+(i*257%1900)-950,((i*271)%1070)-550,6,1);
    }
    for(const d of [-1,1]){
      const bx=d*(520+(t*6+90*d+190)%390),by=-194+Math.cos(t/5)*2;
      c.fillStyle='#a4f5f888';c.fillRect(bx-23,by,39,2);
      c.fillStyle='#173a50';c.fillRect(bx-13,by-4,25,6);
      c.fillStyle='#fff1d4';c.fillRect(bx-10,by-8,19,6);c.fillRect(bx,by-22,1,16);
      for(let i=1;i<13;i++)c.fillRect(bx+2,by-24+i,Math.ceil(i*.65),1);
      c.save();c.translate(d*450,268);c.transform(d,-.51,0,1,0,0);
      for(let j=0;j<5;j++){
        const x=(t*45+(d+1)*194)%950-230+j*41;
        if(x<0||x>520)continue;
        c.fillStyle='#e0ecee';c.fillRect(x,-18,39,20);c.fillStyle='#db583b';c.fillRect(x,-5,39,4);
        c.fillStyle=night>.5?'#ffcf7a':'#294662';for(let i=0;i<5;i++)c.fillRect(x+2+i*7,-14,5,6);
      }
      c.restore();
    }
    movement(c,t,night,hour,!!w?.rain,Math.min(1,(v.crowd+Math.log10(1+s.sales))/4),recent(v.events.shipped)||recent(v.events.received),working);
    if(t-dispatch<16){
      const x=55+(t-dispatch)*14;
      c.save();c.translate(x,255-x*.51);c.transform(1,-.51,0,1,0,0);
      c.fillStyle='#ff9028';c.fillRect(0,-10,17,9);
      c.fillStyle='#172c47';c.fillRect(11,-9,5,4);
      for(const u of [2,12])c.fillRect(u,-2,3,3);
      c.restore();
    }
    c.drawImage(art.canvas,-960,-558);
    for(const {x,y,kind,seed} of lots){
      const stage=stages[expansion.indexOf(seed)];
      c.save();c.translate(x,y);
      if(stage>=0&&stage<6)works(c,t,stage);
      else if(kind==='hq')towerLive(c,t,night,working,celebrate,v.level);
      else if(parks.has(kind)&&stage!==6)parkLive(c,kind,t+seed,night);
      if(kind==='plaza'&&s.season){
        for(let i=-6;i<=6;i++){
          c.fillStyle=['#ff5566','#ffe382','#66fbbe'][Math.floor(t+i+7)%3];
          c.fillRect(i*5,-28-Math.round(i*i*.21),3,4);
        }
      }
      if(night>.22){
        const g=c.createRadialGradient(0,39,1,0,39,18);
        g.addColorStop(0,'#ffd37eac');g.addColorStop(1,'#ffa32900');
        c.fillStyle=g;c.fillRect(-18,21,36,36);c.fillStyle='#ffeaaf';c.fillRect(-1,36,3,3);
      }
      c.restore();
    }
    // The shop row gains one illuminated stall per launch, up to its local capacity.
    for(let i=0;i<Math.min(6,s.products);i++){
      const x=154+i*8,y=-89+i*4;
      c.fillStyle='#233747';c.fillRect(x,y,9,8);
      c.fillStyle=['#fea449','#44d6bd','#f67791'][i%3];c.fillRect(x-1,y-2,11,4);
      c.fillStyle='#ffedac';c.fillRect(x+1,y+3,3,4);
    }
    for(let i=0;i<Math.min(6,s.niches);i++){
      const {x,y}=lots.find(lot=>lot.seed===[41,49,37,31,29,39][i])!;
      c.fillStyle='#141d36';c.fillRect(x,y-46,2,19);
      c.fillStyle=['#ff9f43','#f04d50','#55d982','#389dda','#ffcb54','#cb8cfc'][i];c.fillRect(x+2,y-46,12+Math.sin(t+i)*2,7);
    }
    if(arrival&&t-arrival<10){c.fillStyle='#ffb238';c.fillRect(1,41-(t-arrival)*2,4,7);}
    if(celebrate)for(let i=0;i<44;i++){
      c.fillStyle=['#fbc459','#3dfbdf','#ff7584'][i%3];c.fillRect(Math.sin(i*7+t)*75,-175+(t*39+i*27)%144,3,4);
    }
    if(!w?.rain)for(let i=0;i<11;i++){
      const x=(t*23+i*9)%2150-1060,y=-296+Math.sin(i*5)*36+Math.sin(t*.4)*26;
      c.fillStyle='#182d4e';for(const d of [-1,1])c.fillRect(x+d*3,y+Math.round(Math.sin(t*6+i)*2),5,2);
    }
    c.fillStyle='rgba(255,134,64,'+gold*.18+')';c.fillRect(-960,-558,1920,1080);
    if(w){
      c.fillStyle='rgba(133,155,180,'+(w.fog?.33:w.clouds*.105)+')';c.fillRect(-960,-558,1920,1080);
      if(w.rain){
        c.strokeStyle='#d4edff68';c.beginPath();
        const wind=Math.sin((w.windDirection??270)*Math.PI/180)*Math.min(6,(w.windSpeed??10)/4);
        for(let i=0;i<320+Math.min(800,(w.rainRate??1)*90);i++){
          const x=(i*283+Math.abs(100000-t%100*wind*24))%1920-960,y=(i*277+t*350)%1080-558;
          c.moveTo(x,y);c.lineTo(x-wind,y+10);
        }c.stroke();
      }
      if(w.storm&&!still&&t%19<.18){c.fillStyle='#eef5ff38';c.fillRect(-960,-558,1920,1080);}
    }
  };
}
