import type { CityVisual60 } from '../cityTypes60';
import { ride } from './transit';

const edge='#17253b', shadow='#19274062', white='#fff4d4', gold='#ffc153', mint='#6febc9';
const jackets=['#438fbe','#de6855','#75ab77','#a872b7','#268978','#ef973f'];
const tones=['#ce8963','#f7be89','#985139','#ecad78'];
const confetti=[gold,mint,'#ff7e77','#c1a4ff','#fff8ae'];
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
const ease=(n:number)=>{ const v=clamp(n); return v*v*(3-2*v); };

// One painted slice of the avenue. Event ages are measured from observation,
// independent of scene lifetime, so revisiting a district never replays a sale.
export function results60(c:CanvasRenderingContext2D,index:number,t:number,night:boolean,state:CityVisual60){
  const now=Date.now();
  function age(kind:keyof CityVisual60['events']){
    const when=state.events[kind];
    if(!when || when>now || now-when>=15000)return;
    return t===0?4:(now-when)/1000;
  }
  const sale=age('sale'),delivery=age('received'),dispatch=age('shipped');
  const record=age('record'),goal=age('goal'),launch=age('launch');
  const business=index===0||index===1||index>=16;
  const freight=index===3||index===20;
  const visitors=Math.max(0,Math.min(3,Math.floor(state.crowd)));
  if(record===undefined && !(freight&&(delivery!==undefined||dispatch!==undefined)) &&
     !(business&&(visitors||sale!==undefined||goal!==undefined||launch!==undefined||state.campaign)))return;

  c.save();
  c.beginPath();c.rect(0,0,500,360);c.clip();
  const alpha=c.globalAlpha;
  function r(x:number,y:number,w:number,h:number,tone:string){
    c.fillStyle=tone;
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function box(x:number,y:number,w:number,h:number,tone:string){
    r(x,y,w,h,edge);r(x+1,y+1,w-2,h-2,tone);r(x+1,y+1,w-2,1,'#ffffff73');
  }
  function parcel(x:number,y:number){
    box(x,y,11,9,'#ce824a');r(x+4,y+1,3,7,'#f9cf83');r(x+2,y+4,3,3,white);
  }
  function pedestrian(x:number,y:number,i:number,stride:number,dir:number,bag=false,worker=false){
    const skin=tones[i%tones.length],coat=worker?gold:jackets[i%jackets.length];
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1);
    r(-6,-1,13,2,shadow);
    for(const k of [-stride,stride]){
      r(k-1,-6,3,6,edge);r(k,-2,3,2,edge);r(k,-1,3,1,white);
    }
    const bob=Math.abs(stride)>1.4?-1:0;
    c.translate(0,bob);
    box(-5,-15,10,11,coat);r(-3,-13,2,6,'#ffffff38');
    if(worker)r(-4,-9,8,2,white);
    box(-4,-22,9,9,skin);r(2,-18,1,2,edge);
    r(-4,-22,8,3,edge);r(-4,-20,3,4,edge);
    if(worker){r(-4,-23,9,4,gold);r(-5,-20,12,2,'#df7d32');}
    else if(i%2){r(-6,-21,4,4,'#693839');r(-7,-19,3,5,'#693839');}
    r(3+stride*.4,-11,3,5,skin);
    if(bag){
      const bx=3+Math.round(stride*.5);
      r(bx+2,-9,5,5,edge);r(bx+3,-8,3,3,skin);
      box(bx,-6,9,7,'#e85c51');r(bx+2,-5,2,4,'#ffab68');r(bx+5,-5,2,2,white);
    }
    c.restore();
  }

  if(index===1&&state.campaign){
    // Dedicated rooftop above the accessories shop, away from the project
    // lightbox to its left and the product sign below the roof.
    for(const x of [367,468])box(x,38,4,22,'#778799');
    box(351,14,138,30,night?'#315177':'#456281');r(354,17,132,24,'#131e38');
    r(355,18,2,22,mint);r(360,20,4,4,gold);
    c.textBaseline='middle';c.textAlign='left';c.font='bold 7px monospace';
    c.fillStyle=mint;c.fillText('EM CAMPANHA',368,23);
    c.font='bold 10px sans-serif';c.fillStyle=white;
    const title=Array.from(state.campaign.trim());
    c.fillText(title.length>22?title.slice(0,21).join('')+'…':title.join(''),360,33,121);
    r(358+Math.floor(t*28)%120,41,5,1,gold);
  }
  if(business){
    for(let i=0;i<visitors;i++){
      const dir=i%2?-1:1;
      const offset=(t*(15+i*2)+i*197+index*71)%526;
      const x=dir>0?offset-13:513-offset;
      pedestrian(x,211+i*10,index+i,Math.sin(t*7+i)*2,dir);
    }
    if(sale!==undefined&&(index===1||index===16)){
      const x=(index===1?420:415)-26*Math.max(0,sale-1.3);
      c.globalAlpha=alpha*Math.min(clamp(sale*3),clamp(15-sale));
      pedestrian(x,202+24*clamp(sale/1.3),3,Math.sin(sale*7)*2,-1,true);
      if(sale<2.5){
        const y=174-sale*7;
        r(x-3,y,7,1,gold);r(x,y-3,1,7,gold);r(x-1,y-1,3,3,white);
      }
      c.globalAlpha=alpha;
    }
  }
  if(freight&&delivery!==undefined){
    const y=index===3?178:224;
    const x=Math.round(544-260*ease(delivery/3)-342*ease((delivery-11)/4));
    r(x-39,y-2,84,5,shadow);
    box(x-38,y-20,23,17,'#237c89');box(x-33,y-26,20,23,'#38a8a0');
    box(x-32,y-24,14,10,night?'#355471':'#85cae0');r(x-31,y-22,2,6,white);
    box(x-14,y-33,52,29,night?'#7591a6':'#dfdfce');
    r(x-13,y-14,49,6,'#26778b');r(x-13,y-9,49,2,mint);
    for(let i=0;i<3;i++)r(x+3+i*4,y-23-i*2,3,7+i*2,'#227780');
    r(x-38,y-10,4,3,white);r(x+34,y-9,3,3,'#fa695e');
    for(const wheel of [-26,18,29]){
      box(x+wheel-4,y-8,9,9,edge);r(x+wheel-2,y-6,5,5,'#9fb1ba');
    }
    if(delivery>=3&&delivery<11){
      const step=(delivery-3)%4;
      const dx=step<2?ease(step/2):ease((4-step)/2);
      const worker=x+48+48*dx;
      r(x+36,y-5,17,3,edge);
      pedestrian(worker,y+6,4,Math.sin(step*7)*2,step<2?1:-1,false,true);
      if(step<2)parcel(worker+2,y-10);
      if(delivery>=5)parcel(x+98,y-3);
      if(delivery>=9)parcel(x+98,y-11);
    }
  }
  if(freight&&dispatch!==undefined){
    const x=75+470*ease((dispatch-1.4)/13);
    ride(c,x,239,'bike',1,Math.max(0,dispatch-1.4)*1000,night);
    parcel(x-15,226);
  }
  if(business&&(goal!==undefined||launch!==undefined)){
    const elapsed=goal??launch??0;
    c.globalAlpha=alpha*clamp(15-elapsed);
    for(let j=0;j<44;j++){
      const phase=(elapsed*.31+j*.318)%1;
      const x=18+j*67%464+7*Math.sin(phase*10+j);
      r(x,8+phase*80,j%2+1,3,confetti[j%confetti.length]);
    }
    c.globalAlpha=alpha;
  }
  if(record!==undefined){
    for(let j=0;j<2;j++){
      const phase=(record*.48+j*.5+index*.17)%1;
      const x=100+288*j,y=38+(index*13+j*7)%16;
      const color=confetti[(j+index)%confetti.length];
      c.globalAlpha=alpha*clamp(15-record)*(1-phase*phase);
      if(phase<.2){
        r(x,y+60-phase*300,2,7,white);r(x,y+67-phase*300,2,4,gold);
      }else{
        const p=(phase-.2)/.8;
        for(let i=0;i<24;i++){
          const a=i*Math.PI/12+j,d=Math.sqrt(p)*(i%2?27:42);
          const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d+24*p*p;
          r(u-1,v-1,4,4,'#fc955866');r(u,v,2,2,i%3?color:white);
        }
      }
    }
  }
  c.restore();
}
