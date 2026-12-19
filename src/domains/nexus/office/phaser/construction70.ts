// Each storefront can represent a different product as the district rotates.
// No construction clock or conversions are inferred by this renderer.
export type Plot70={stage:number;visits?:number;checkouts?:number;sales?:number;name?:string};
type Canvas=CanvasRenderingContext2D;
const ink='#17253b',yellow='#ffbe42',pale='#fff2bc',shadow='#111b3c52',safety='#eb6f38';
const paint=['#51b8ab','#fc9061','#7aaedf','#c387c4','#ffd46f'];
const stages=['RESERVADO','PREPARAÇÃO','FUNDAÇÃO','ESTRUTURA','ACABAMENTO'];
const clamp=(n:number)=>Math.max(0,Math.min(n,1));
const clean=(value?:number)=>value&&Number.isFinite(value)&&value>0?Math.floor(value):0;

// Systematic sampling spreads sparse outcomes across time. Density is bounded
// even for very large traffic counts. Paid orders may lack a tracked checkout.
export function sample70(plot:Plot70,sequence:number){
  const paid=clean(plot.sales),through=Math.max(paid,clean(plot.checkouts));
  const total=Math.max(through,clean(plot.visits));
  if(!total)return;
  const rank=((sequence%total)+total)%total;
  const before=Math.ceil(rank*through/total);
  const after=Math.ceil((rank+1)*through/total);
  return {
    visitors:Math.min(3,1+Math.floor(Math.log10(total))),
    enters:after>before,
    buys:through>0&&Math.ceil(after*paid/through)>Math.ceil(before*paid/through),
  };
}

function pen(c:Canvas,night:boolean){
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  const box=(x:number,y:number,w:number,h:number,color:string)=>{
    r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,color);r(x+1,y+1,w-2,1,'#ffffff77');
    r(x+1,y+h-2,w-2,1,shadow);
  };
  function beam(x:number,y:number,u:number,v:number,color:string,width=1){
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))/2));
    for(let i=0;i<=n;i++)r(x+(u-x)*i/n,y+(v-y)*i/n,width+1,2,color);
  }
  function person(x:number,y:number,dir:number,walk:number,seed:number,bag=false,worker=false){
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1);
    r(-7,-1,14,2,shadow);
    for(const a of [-1,1]){
      const leg=a*(1+walk);
      r(leg-1,-7,3,7,ink);r(leg,-2,3,2,ink);
    }
    c.translate(0,Math.round(Math.abs(walk)*-.4));
    const skin=['#ffd39b','#bb7950','#efab70'][seed%3];
    box(-5,-14,10,10,worker?safety:paint[seed%paint.length]);
    r(-3,-12,2,6,worker?pale:'#ffffff4a');
    box(-4,-21,9,9,skin);r(2,-17,1,2,ink);
    r(-4,-21,8,3,ink);r(-4,-20,2,5,ink);
    if(worker){
      r(-4,-22,9,4,yellow);r(-5,-19,12,2,yellow);
      r(-2,-22,3,1,pale);r(-4,-8,8,2,pale);
    }else if(seed%2)r(-6,-20,4,9,'#532632');
    r(3+walk,-11,3,5,skin);
    if(bag){
      r(6,-11,5,5,ink);r(7,-10,3,3,pale);
      box(4,-8,9,9,safety);r(7,-6,3,4,pale);
    }
    c.restore();
  }
  const steel=night?'#677d98':'#adb9bd',timber=night?'#94664f':'#df985b';
  function operator(x:number,y:number){
    // Helmet, visor and a hand on the controls behind the cab glazing.
    r(x,y,6,7,safety);r(x,y-4,5,5,'#e69865');
    r(x-1,y-6,7,2,yellow);r(x-1,y-5,8,1,pale);
    r(x+3,y-3,2,1,ink);r(x+3,y+2,4,2,pale);
  }
  function foreman(t:number,seed:number){
    // Signal the crane operator from outside the load's travel envelope.
    person(61,167,-1,0,seed+1,false,true);
    const wave=Math.sin(t*4)*4;
    beam(57,155,52,152+wave,pale);
    beam(52,152+wave,50,141+wave,ink);
    r(45,141+wave,6,5,safety);
    r(45,141+wave,5,1,yellow);
  }
  function mixer(t:number){
    // A small portable concrete mixer on two wheels, not part of the crane.
    box(21,168,29,4,ink);
    for(const x of [22,41]){box(x,169,7,6,ink);r(x+2,170,3,3,steel);}
    beam(27,169,33,151,ink,2);beam(45,169,36,151,ink,2);
    box(28,144,16,19,yellow);
    box(24,148,23,10,yellow);
    box(21,149,6,8,steel);
    for(let i=0;i<3;i++){
      const phase=t*2.6+i*Math.PI*2/3;
      if(Math.cos(phase)>0)r(28,152+Math.sin(phase)*8,15,2,safety);
    }
    r(32,151,6,4,ink);r(34,152,2,2,steel);
    const tilt=Math.max(0,Math.sin(t*1.4));
    if(tilt>.3){
      for(let k=0;k<5;k++){
        const p=(t*1.7+k*.2)%1;
        r(21-p*7,154+p*p*15,3,3,steel);
      }
    }
    box(7,167,17,5,'#7c8da2');
  }
  function site(stage:number,t:number,seed:number,index:number,name?:string){
    // Cover only the lot being developed, leaving adjoining street lamps clear.
    const roof=[33,25,31,25,38,30][index]??25;
    r(-75,roof+12,150,137,night?'#25344e':'#90a8af');
    for(let i=0;i<6;i++){
      const x=-75+i*25,top=index===1&&seed===4&&(i===2||i===3)?25:roof+(i*7+seed)%12;
      r(x,top,25,116,night?'#223045':'#7995a1');
      r(x+15,top,9,110,shadow);
      for(let j=0;j<9;j++){
        for(let a=0;a<3;a++)r(x+3+a*6,top+5+9*j,3,4,night?(j+i+a)%4?'#475572':'#f9cd83':'#bad2d1');
      }
    }
    r(-75,130,150,67,night?'#635356':'#c69462');
    r(-75,130,150,5,shadow);
    for(let k=0;k<68;k++)r((seed+39*k)%144-73,135+k*37%60,k%4+1,2,k%2?shadow:'#ffeab33c');
    for(let k=0;k<12;k++)box(k*12-72,114,13,19,timber);
    if(stage===0){
      for(let i=0;i<4;i++){
        const u=i%2?54:-54,v=i<2?144:175;
        box(u,v-15,4,16,timber);r(u,v-15,4,4,safety);
        r(-52,v-9,108,1,pale);
        r(u+1,135,1,32,pale);
      }
      for(let i=0;i<8;i++){
        r(-65+i*14,172+i%3*3,2,4,'#516c43');r(-63+i*14,171+i%3*3,2,5,'#82aa59');
      }
      box(-21,115,42,28,'#367f9e');
      for(let i=0;i<5;i++)r(-16,119+i*4,32,1,'#ffffff48');
      r(-11,120,1,18,pale);r(-11,120,20,1,pale);r(9,120,1,18,pale);
      r(-11,138,21,1,pale);r(-3,127,12,1,pale);r(-3,127,1,11,pale);
    }
    if(stage===1){
      // Tracked excavator, articulated boom, soil and moving bucket.
      for(let j=0;j<18;j++)r(17+j*1.3,168-j,45-2*j,2,j%3?'#915c41':'#835237');
      box(-56,155,42,10,'#47506a');
      for(let j=0;j<5;j++)box(-54+j*8,157,6,6,steel);
      box(-55,145,40,12,yellow);box(-48,126,22,21,yellow);
      box(-45,129,16,15,night?'#ffe68b':'#5a99ac');r(-38,130,2,13,ink);
      operator(-35,137);
      r(-44,123,5,3,Math.sin(t*5)>0?yellow:safety);
      foreman(t,seed);
      const x=5+8*Math.sin(t),y=114+7*Math.cos(t),v=138+14*Math.cos(t);
      for(const [w,col] of [[5,ink],[3,yellow]] as const){
        beam(-21,146,x,y,col,w);beam(x,y,23,v,col,w);
      }
      box(16,v,16,10,'#5f6571');r(11,v+9,19,3,ink);
    }
    if(stage>=2){
      box(-59,139,119,36,steel);
      for(let j=0;j<10;j++)r(-56+j*12,141,1,32,shadow);
      for(let j=0;j<4;j++)r(-57,144+j*8,115,1,shadow);
      for(let i=-2;i<=2;i++){
        const x=i*24;
        box(x-6,149,13,10,'#879199');
        for(let k=0;k<3;k++)r(x-4+k*4,133,1,21,'#704138');
      }
      if(stage>=3){
        // A steel skeleton gains masonry, glazing and a painter's scaffold.
        const roof=stage===3?96:59;
        for(let j=-2;j<=2;j++)box(j*26-3,roof,7,155-roof,steel);
        for(let y=152;y>=roof;y-=28){
          if(stage===4&&y>70)for(let j=-2;j<2;j++){
            box(j*26+3,y-21,21,23,'#af664c');
            box(j*26+6,y-18,15,16,night?'#ebad63':'#6ab1bb');
            r(j*26+13,y-17,1,14,ink);
          }
          box(-60,y,120,7,steel);
        }
        if(stage===4){
          for(const x of [-62,26,60])r(x,64,3,103,yellow);
          for(let j=0;j<4;j++){
            box(24,78+j*22,40,5,timber);
            beam(27,60+j*22,59,78+j*22,yellow);
            beam(59,60+j*22,27,78+j*22,yellow);
          }
          person(-28,96,1,0,seed,false,true);
          r(-21,83+3*Math.sin(t*3),4,10,ink);r(-22,81+3*Math.sin(t*3),7,4,pale);
        }
      }
      if(stage<=3){
        const height=stage===2?70:41;
        box(-44,height,13,161-height,'#624f46');
        for(let i=height;i<150;i+=10)beam(-42,i,-34,i+9,yellow);
        for(const u of [-43,-34])r(u,height,2,158-height,yellow);
        box(-66,height,131,8,yellow);
        for(let i=0;i<15;i++)r(-63+8*i,height+3,4,2,ink);
        box(-62,height+7,15,12,steel);
        box(-33,height+7,15,15,yellow);box(-31,height+9,11,10,'#538da2');
        operator(-29,height+15);
        const hook=19+22*Math.sin(t*.52),v=height+38+14*Math.sin(t*.92);
        box(hook-4,height+6,9,5,'#5b6b73');
        r(hook,height+10,1,v-height-10,ink);
        beam(hook,v,hook-10,v+8,ink);beam(hook,v,hook+10,v+8,ink);
        box(hook-14,v+8,29,7,timber);r(hook-8,v+8,2,7,ink);r(hook+7,v+8,2,7,ink);
        r(-40,height-7,3,7,ink);r(-41,height-8,5,3,Math.sin(t*4)>0?'#ff5756':ink);
      }
    }
    if(stage>0){
      if(stage===2)mixer(t);
      if(stage===3)foreman(t,seed);
      // Bring timber from the stack to a work station, pause for the handoff
      // and return empty. Keep a clear walking lane in front of the plant.
      const span=stage===2?30:64,phase=t%12;
      const out=clamp((phase-1)/4),back=clamp((phase-7)/4);
      const x=-33+span*(out-back);
      const walking=out>0&&out<1||back>0&&back<1;
      person(x,176,phase<6?1:-1,walking?Math.sin(t*8)*1.5:0,seed,false,true);
      if(phase>.5&&phase<5.7){
        box(x-8,165,23,5,timber);r(x+3,166,3,3,pale);
      }
      if(stage===4){
        const lift=4*Math.sin(t*1.8);
        box(24,113+lift,40,4,steel);
        for(const pos of [27,60])r(pos,59,1,54+lift,ink);
        person(43,113+lift,-1,0,seed+2,false,true);
        const drill=36+Math.sin(t*28);
        r(drill-5,101+lift,8,4,yellow);
        r(drill-8,102+lift,4,1,ink);
        if(Math.sin(t*4)>.1)for(let j=0;j<4;j++){
          const spark=(t*4+j/4)%1;
          r(drill-8-spark*(3+j),102+lift+spark*spark*8,1,2,pale);
        }
      }
      for(let i=0;i<3;i++)box(-67,175-i*6,30,6,timber);
    }
    box(-72,179,144,21,night?'#2a4356':'#467180');
    for(let i=0;i<14;i++)r(-70+10*i,181,2,17,shadow);
    for(const u of [-70,51]){
      box(u,177,20,15,yellow);
      for(let i=0;i<3;i++)beam(u+2+6*i,188,u+6+6*i,180,ink,2);
      box(u+7,171,6,7,Math.sin(t*5)>0?pale:safety);
    }
    box(-47,171,94,29,ink);
    c.textAlign='center';c.textBaseline='middle';
    c.font='bold 8px sans-serif';c.fillStyle=yellow;c.fillText(stages[stage],0,180);
    c.font='bold 10px sans-serif';c.fillStyle=pale;c.fillText(name?.slice(0,26)||'Cidade Hub',0,191,88);
  }
  return {r,box,person,site};
}

export function paintProgress70(c:Canvas,index:number,t:number,night:boolean,plots:Plot70[]){
  const {r,box,person,site}=pen(c,night);
  for(let i=0;i<3;i++){
    const plot=plots[i];
    if(!plot)continue;
    const seed=3*index+i,stage=Math.max(0,Math.min(6,Math.floor(plot.stage)));
    c.save();c.translate(85+165*i,0);c.beginPath();c.rect(-75,25,150,191);c.clip();
    if(stage<5)site(stage,t+seed*2,seed,index,plot.name);
    else {
      if(stage===5){
        for(const d of [-1,1]){
          box(d*25-2,177,5,24,yellow);
          for(let k=0;k<3;k++){
            const x=d*(25+9*k)+Math.sin(t*2+k)*2,y=146+k%2*9+Math.cos(t*2+k)*2;
            r(d*(25+9*k),y,1,178-y,pale);
            r(x-4,y-6,9,11,ink);r(x-5,y-4,11,6,ink);
            r(x-4,y-4,9,6,paint[(seed+k)%5]);r(x-3,y-6,7,10,paint[(seed+k)%5]);
            r(x-2,y-5,2,3,pale);
          }
        }
        r(-24,182,49,4,'#e64147');r(-24,182,49,1,'#ff9a73');box(-4,180,9,8,'#d4383e');
        for(let k=0;k<18;k++)r((k*29+seed*9)%122-61,53+(k*19+t*26)%75,2,3,paint[k%5]);
      }
      const count=sample70(plot,0)?.visitors??0;
      for(let k=0;k<count;k++){
        const phase=t/12+k/count+seed*.19;
        const visitor=sample70(plot,Math.floor(phase)*count+k)!;
        const progress=phase%1,dir=(seed+k)%2===0?1:-1;
        const target=visitor.enters?0:-38+5*(k-1);
        const approach=clamp(progress/.31),leave=clamp((progress-.62)/.38);
        const x=dir*(-65+(65+target)*approach+(65-target)*leave);
        const step=visitor.enters?clamp((progress-.31)/.1)-clamp((progress-.52)/.1):0;
        c.save();
        c.globalAlpha*=clamp(1-step)*clamp(Math.min(progress,1-progress)*15);
        person(x,207+k*3-17*step,dir,approach<1||leave?Math.sin(t*8)*1.5:0,seed+k,visitor.buys&&progress>.52);
        c.restore();
      }
    }
    c.restore();
  }
}
