import { avenues } from '../cityLoop';

type Context = CanvasRenderingContext2D;
const materials = {
  granite: ['#aa9e98','#d6cdc2','#e0d6ca','#cbbfb7'],
  brick: ['#996b5b','#cc9473','#dca580','#d8a283'],
  timber: ['#826052','#bf9169','#cca477','#b58969'],
  basalt: ['#737882','#a0a8a8','#99a1a4','#acb0ab'],
} as const;

export function paving80(index:number) {
  const district = index - avenues.length;
  const place:string = avenues[index] ?? '';
  if(place==='lake'||place==='beach'||place==='lookout'||place==='pool')return 'timber';
  if(place==='market'||place==='trucks'||place==='petpark'||district===0||district===2)return 'brick';
  if(place==='metro'||place==='parking'||place==='track'||district===3||district===4)return 'basalt';
  return 'granite';
}

// Baked once into the street backdrop, never into the navigation layer.
export function paintWalk80(c:Context,index:number,night:boolean) {
  const kind=paving80(index);
  const palette=materials[kind];
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h);
  };
  c.save(); c.translate(index*500,0);
  c.beginPath();c.rect(0,200,500,52);c.rect(0,313,500,47);c.clip();
  const plank=kind==='timber';
  const width=plank?64:kind==='brick'?14:kind==='basalt'?32:22;
  const height=plank?7:kind==='brick'?6:11;
  for(const start of [200,313]){
    r(0,start,500,52,palette[0]);
    for(let j=0;j*height<52;j++){
      const y=start+j*height;
      for(let x=-(j%2)*width/2;x<500;x+=width){
        const seed=x*13+j*29+start*37+index*43;
        r(x,y,width-1,height-1,palette[1+(seed%7)%3]);
        r(x,y,width-1,1,'#fff7dc45');
        if(plank){
          r(x+3,y+3,1,1,'#514247');
          r(x+6+seed%23,y+2+seed%3,12+seed%19,1,'#5b413953');
        }else if(seed%11===0){
          r(x,y,3,2,palette[0]);r(x+3,y+1,2,1,'#49363957');
          r(x+5,y+2,1,2,'#49363957');
        }else if(seed%3===1)r(x+3+seed%(width-7),y+2,3,1,'#352a4030');
      }
    }
  }
  for(const y of [247,313]){
    r(0,y,500,5,'#736a68');
    for(let x=0;x<500;x+=25){
      const tone=x>=225&&x<275?'#e8bb67':'#bbb7a9';
      r(x,y,24,4,tone);r(x,y,24,1,'#fff6d77a');
    }
    for(const x of [64,408]){
      r(x,y,18,5,'#4e5359');
      for(let i=1;i<17;i+=3)r(x+i,y+1,2,3,'#272637');
    }
    for(let x=226;x<275;x+=4)r(x,y+1,2,2,'#ffda82');
  }
  // Drop shadows at the building edge and dark joints under the curb.
  r(0,200,500,7,'#1b16321c');r(0,200,500,3,'#221b3224');
  r(0,317,500,2,'#221b3224');
  if(night)r(0,200,500,160,'#0a1c40ac');
  c.restore();
}

// Mirror the actual block, including its current shutters, signs and lighting.
// Narrow strips produce a small ripple without canvas readbacks.
export function wetWalk80(c:Context,backdrop:HTMLCanvasElement,index:number,t:number,
  night:boolean,wetness:number,raining:boolean){
  if(wetness<=0)return;
  const opacity=c.globalAlpha*Math.min(1,wetness);
  const origin=index*500;
  c.save();c.imageSmoothingEnabled=false;
  for(const [i,x] of [36,104,185,309,391,462].entries()){
    const seed=index*11+i*7;
    const y=215+(seed*9)%24;
    const radius=Math.round((19+seed%14)*(.55+.45*wetness));
    const mid=origin+x;
    c.fillStyle=night?'#142338':'#6a94a4';
    c.globalAlpha=opacity*.58;
    c.beginPath();c.ellipse(mid,y,radius,5,0,0,2*Math.PI);c.fill();
    c.globalAlpha=opacity*(night?.72:.48);
    for(let row=0;row<5;row++){
      const span=Math.floor(radius*[.42,.84,.98,.87,.57][row]);
      const drift=Math.round(Math.sin(t*3+seed+row*1.6)*(raining?1.8:.55));
      c.drawImage(backdrop,mid-span+drift,181-row*19,2*span,19,mid-span,y-5+row*2,2*span,2);
    }
    c.globalAlpha=opacity*.58;
    c.fillStyle=night?'#ffdd95':'#e0f6ff';
    c.fillRect(mid-radius+6,y+3,radius-6,1);
    if(raining){
      const progress=(t*1.5+seed*.27)%1;
      c.globalAlpha=opacity*(1-progress)*.75;
      const size=Math.round(progress*9);
      for(const side of [-1,1])c.fillRect(mid+5+side*size,y+side,3,1);
    }
  }
  c.restore();
}
