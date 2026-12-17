import {shops} from '../urbanHours';

const palettes = [
  ['#192f3f','#19494a','#236459','#33805a','#64a55a','#add36c'],
  ['#262c43','#643644','#994147','#c35b49','#e8814d','#ffc66b'],
  ['#152e3d','#13424e','#205e61','#2f8270','#4da582','#88ce89'],
  ['#121b2e','#15263a','#19384a','#21505b','#286163','#498377'],
  ['#151c30','#302538','#4a3046','#65394d','#844556','#ae625b'],
  ['#111b32','#112941','#13354c','#18485a','#216262','#407977'],
];

// Cache the six crowns. Drawing a complete sprite also fades the underlying
// branches uniformly when an agent passes behind the tree.
const crowns = new Map<number,HTMLCanvasElement>();
function crown(key:number){
  const cached=crowns.get(key);
  if(cached)return cached;
  const image=document.createElement('canvas');
  image.width=54;image.height=40;
  const c=image.getContext('2d')!;
  const p=palettes[key];
  const shape=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;
    for(let row=-h;row<=h;row++){
      const span=Math.round(w*Math.sqrt(1-(row/h)**2));
      c.fillRect(x-span,y+row,span*2+1,1);
    }
  };
  const clusters=[[27,21,16],[16,23,11],[38,22,11],[24,25,10],[33,15,11],[20,15,10],[26,10,9]];
  for(const [x,y,r] of clusters)shape(x,y,r+2,r,p[0]);
  for(const [x,y,r] of clusters){
    shape(x,y,r+1,r-1,p[1]);
    shape(x,y-1,r,r-2,p[2]);
    shape(x-1,y-3,r-2,r-4,p[3]);
    shape(x-2,y-5,r-4,r-6,p[4]);
    for(let j=0;j<6;j++){
      const dx=x-r+2+j*3;
      const dy=y-r+3+(x+j*7)%4;
      c.fillStyle=p[j%2?4:5];
      c.fillRect(dx,dy,3,2);
      c.fillStyle=p[2];c.fillRect(dx+1,dy+5,2,2);
    }
  }
  crowns.set(key,image);
  return image;
}

export function depth50(c:CanvasRenderingContext2D,index:number,t:number,hour:number,night:boolean,actors:{x:number;y:number}[]){
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  c.save();
  c.imageSmoothingEnabled=false;
  const sun=Math.cos(Math.PI*Math.max(0,Math.min(1,(hour-6)/12)));
  const alpha=c.globalAlpha;
  // These two roof details align with the café emblem and restaurant chimney.
  if(index===0||index===1){
    const shop=index===0?shops.cafe:shops.restaurant;
    if(hour>=shop.start&&hour<shop.end){
      const cafe=index===0;
      for(let i=0;i<5;i++){
        const age=(t*.26+i/5)%1;
        const x=(cafe?80:36)+age*(14+Math.sin(t*1.5+i)*6);
        const y=(cafe?55:47)-age*36;
        const w=Math.round((cafe?2:6)+age*9);
        c.globalAlpha=alpha*.56*(1-age);
        r(x-w/2,y,w,3,'#fff8dd');
        r(x-w/2+2,y-2,w-1,2,'#fffbec');
        if(!cafe)r(x-w/2+1,y+3,w-1,2,'#cde2ed');
      }
      c.globalAlpha=alpha;
    }
    if(!night){
      for(const x of index===0?[80,420]:[80,250,420]){
        const phase=(t*.11+x*.013)%1;
        if(phase>.25)continue;
        const glint=x-56+phase*120;
        c.globalAlpha=alpha*.6*Math.sin(phase*4*Math.PI);
        for(let k=0;k<7;k++)r(glint-k,162+k,2,1,'#f8ffff');
        r(glint-3,163,1,7,'#ffffff');r(glint-6,166,7,1,'#ffffff');
      }
      c.globalAlpha=alpha;
    }
  }
  // Leave a broad sightline at the pedestrian crossing and both park entrances.
  for(const [i,base] of [40,108,182,322,395,461].entries()){
    const seed=index*19+i*7;
    const x=base+(seed*13)%15-7;
    const y=352+seed%6;
    const key=(night?3:0)+(seed%9===2?1:seed%2===0?2:0);
    const shade=night?0:Math.round(sun*Math.min(34,x-1,499-x));
    const sway=Math.round(1.15*Math.sin(t*1.4+seed)+.6*Math.sin(t*.61+seed));
    const w=40+seed%4*4;
    const h=30+seed%4*3;
    let visibility=1;
    for(const a of actors){
      const distance=Math.max(Math.abs(x-a.x)-w/2,Math.abs(a.y-y+8)-31);
      visibility=Math.min(visibility,Math.max(.24,Math.min(1,distance/12)));
    }
    c.globalAlpha=alpha*visibility;
    for(let k=0;k<5;k++){
      const cx=x+shade*(k+1)/7;
      const span=Math.min(12+k*3,Math.floor(cx),Math.floor(500-cx));
      r(cx-span,y-3+k*2,span*2,2,'#11203855');
    }
    r(x-13,y-5,26,7,'#1b2939');r(x-12,y-4,24,4,night?'#273547':'#665244');
    r(x-4,y-23,8,23,'#182332');r(x-3,y-23,5,22,night?'#493747':'#774034');
    r(x-3,y-19,2,17,night?'#81524f':'#b0744d');
    for(let j=0;j<6;j++)r(x+1+j,y-8-j,4,3,'#182332');
    c.drawImage(crown(key),x-w/2+sway,y-h-9,w,h);
    for(let j=0;j<3;j++){
      const p=(t*.12+j/3+seed*.17)%1;
      const dx=x+Math.sin(t*.9+seed+j)*5+(j%2?1:-1)*(10+p*10);
      r(dx,y-21+p*21,2,1,palettes[key][4+j%2]);
    }
    c.globalAlpha=alpha;
    if(night&&i%2===0){
      const blink=.5+.5*Math.sin(t*2+seed);
      const u=x+23+Math.sin(seed+t)*3,v=y-12+Math.sin(seed+t*.6)*4;
      c.globalAlpha=alpha*blink;
      r(u-2,v-2,5,5,'#f0fd812b');r(u,v,1,1,'#fffbb2');
      c.globalAlpha=alpha;
    }
  }
  c.restore();
}
