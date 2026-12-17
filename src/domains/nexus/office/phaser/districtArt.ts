import type Phaser from 'phaser';
import type { District } from '../city';
import type { FloorKit } from '../floorKit';

const ink='#293946',stone='#dcc4a0',wood='#a3543e',gold='#f8bd63';
const lamps=[18,482];
export function paintDistrict(c:CanvasRenderingContext2D,key:District){
  c.save();c.scale(2,2);c.imageSmoothingEnabled=false;
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  const oval=(x:number,y:number,w:number,h:number,color:string)=>{
    for(let i=-h;i<=h;i++){
      const d=Math.round(w*Math.sqrt(1-i*i/(h*h)));
      r(x-d,y+i,2*d+1,1,color);
    }
  };
  const box=(x:number,y:number,w:number,h:number,color:string)=>{
    r(x,y,w,h,ink);r(x+2,y+2,w-4,h-4,color);r(x+2,y+2,w-4,1,'#fff4cf87');
  };
  function tree(x:number,y:number,i:number){
    oval(x+5,y,17,5,'#30394544');box(x-4,y-24,9,25,wood);
    const leaves=i%4===0?['#923c47','#db6058','#ff9868']:['#18494a','#257162','#77aa62'];
    for(const [dx,dy,s] of [[0,-28,18],[-9,-22,11],[10,-21,10],[-4,-36,11]]){
      oval(x+dx,y+dy,s+1,s,ink);oval(x+dx,y+dy-1,s,s-1,leaves[0]);
      oval(x+dx-2,y+dy-4,s-3,s-4,leaves[1]);oval(x+dx-4,y+dy-6,4,2,leaves[2]);
    }
  }
  function bench(x:number,y:number){
    oval(x+3,y+1,32,5,'#35405447');
    for(const dx of [-23,20])r(x+dx,y-18,4,20,ink);
    for(let k=0;k<3;k++)box(x-28,y-20+6*k,56,k===2?8:7,'#c97b49');
  }
  function stall(x:number,y:number,color:string,kind:number){
    oval(x+3,y,57,6,'#3c31434d');box(x-50,y-55,100,56,wood);
    r(x-46,y-48,92,32,'#463543');box(x-51,y-15,102,17,'#b46b48');
    for(let i=0;i<9;i++)r(x-46+11*i,y-10,2,10,wood);
    for(let i=0;i<3;i++){
      const u=x-42+29*i;
      box(u,y-24,26,11,'#d69556');
      for(let j=0;j<6;j++){
        const v=u+5+j%3*8,w=y-22-Math.floor(j/3)*5;
        if(kind===2)r(v,w,1,9,'#618652');
        oval(v,w,kind===1?5:3,3,[['#e85c41','#87bc56','#f6a439'],['#edb45f','#d58753','#ffdb88'],['#fe98b2','#ffd460','#c599ed']][kind][i]);
        r(v-1,w-2,2,1,'#fff5bd');
      }
    }
    box(x-55,y-64,110,24,color);
    for(let i=0;i<11;i++){
      const u=x-54+i*10;const stripe=i%2?'#fff1cf':color;
      r(u,y-62,9,19,stripe);oval(u+4,y-43,4,4,stripe);
    }
    r(x-52,y-59,104,2,'#fff6cc69');
  }
  // Pixel-stepped flagstones. Arc profiles leave every use point on the apron accessible.
  function path(x:number,y:number,w:number,margin:number){
    const radius=Math.round(w+Math.sin((x+y)*.1)*1.6);
    oval(x,y,radius-margin*2,Math.round(radius*.52)-margin,margin?'#ecce9a':'#ad925b');
  }
  // Keep the sky strip transparent for the shared daylight panorama.
  c.clearRect(0,0,500,32);
  r(0,30,500,290,key==='lake'?'#649c73':stone);
  for(let y=100;y<320;y+=12)for(let x=-24+(y%24);x<500;x+=24){
    r(x,y,23,11,key==='lake'?'#78ac77':(x+y)%5?'#e5cfae':'#ead8b7');
  }
  if(key==='lake'){
    r(0,44,500,137,'#27778a');r(0,57,500,117,'#43a4ac');
    for(let i=0;i<28;i++)tree(i*19,54+i%3*4,i);
    for(let i=0;i<100;i++)r(i*89%500,65+i*43%106,7+i%13,1,'#94d7cb');
    for(let i=0;i<500;i++){
      const shore=168+Math.floor(4*Math.sin(i/17)+3*Math.sin(i/9));
      r(i,shore,1,184-shore,'#327268');r(i,shore+2,1,184-shore,'#84b666');
      if(i%6===0)r(i,shore-3,1,6,'#a2c974');
      if(i%17===0)r(i-1,shore-6,3,6,'#6e624b');
    }
    for(const border of [0,1])for(let i=0;i<=180;i+=3){
      for(const d of [-1,1]){
        const y=312-.69*i+17*Math.sin(i/36);
        path(250+d*i,y,17,border);
      }
      path(250,188+i*.72,14,border);
    }
    for(let i=0;i<180;i++){
      const x=(i*37)%490,y=185+(i*17)%123;
      if(Math.abs(y-(312-.69*Math.abs(x-250)+17*Math.sin(Math.abs(x-250)/36)))<6)r(x,y,4,1,'#ceb182');
    }
    for(let i=0;i<2;i++){
      box(14+360*i,215,112,35,'#91bc74');bench(82+336*i,248);
      tree(33+425*i,242,i);tree(28+445*i,295,i+1);
    }
    box(160,117,180,68,wood);
    for(let i=0;i<11;i++)r(162,119+i*6,176,5,i%3?'#c68c61':'#dca276');
    for(const x of [164,247,330])box(x,108,7,21,'#ac6948');
    r(166,111,168,3,wood);
    box(212,194,76,24,'#e97053');
    for(let i=0;i<7;i++)r(216+i*10,196,4,20,'#fbe0a2');
    box(240,196,20,14,wood);oval(249,196,8,3,gold);
  }else{
    r(0,70,500,36,'#a7a6a1');
    for(let i=0;i<500;i+=16)r(i,72,15,32,'#c3bfb3');
    r(0,30,500,40,'#52536a');
    for(let i=0;i<500;i+=21)r(i,48,13,2,'#ecd1a2');
    for(let i=0;i<6;i++)r(233,32+i*6,34,3,'#ece0c9');
    r(0,69,500,4,ink);r(0,70,500,2,'#fff1cb');
    if(key==='plaza'){
      // Mosaic plaza with radiating brick spokes and curved flower beds.
      for(let j=0;j<5;j++)oval(250,190,92-j*4,53-j*2,['#97765a','#e7c588','#8e7263','#eebc87','#deb393'][j]);
      for(let j=0;j<28;j++){
        const a=j*Math.PI/14;
        for(let k=48;k<=91;k+=2)r(250+Math.sin(a)*k,190+Math.cos(a)*k*.58,2,2,'#a4795b95');
        oval(250+Math.sin(a)*85,190+Math.cos(a)*49,3,2,j%2?'#699594':'#fff1ca');
      }
      for(const side of [-1,1]){
        const x=250+side*144;
        for(const [y,w,h] of [[256,65,12]]){
          oval(x,y,w,h,'#af835f');oval(x,y-2,w-2,h-1,'#f2deb8');oval(x,y-3,w-5,h-3,'#5c924d');
          for(let j=0;j<14;j++){
            const dx=x-w+8+j*(w-8)/7,dy=y-4+Math.sin(j*5)*2;
            oval(dx,dy,4,3,'#337060');oval(dx,dy-2,2,2,j%2?'#fdc780':'#eb7784');
          }
        }
      }
      box(49,83,100,43,'#6ea5b3');
      for(let i=0;i<3;i++)box(52+i*32,88,30,31,'#90bec0');
      box(44,76,110,13,'#276f74');box(56,116,62,9,'#bd7554');
      box(129,94,13,22,'#fff0bd');r(132,99,7,2,wood);r(132,105,7,2,'#297b87');
      stall(400,134,'#b74c45',1);box(384,98,32,12,ink);
      c.fillStyle='#fff1b6';c.font='bold 8px monospace';c.fillText('CAFÉ',390,107);
      oval(250,197,47,21,'#43374f51');
      for(const [y,w,h,color] of [[192,44,22,ink],[189,43,21,'#a29a96'],[185,42,20,'#fff0cb'],[185,37,16,'#3d99ae']] as const)oval(250,y,w,h,color);
      box(245,156,10,34,'#cdb596');oval(250,165,18,7,ink);oval(250,162,18,6,stone);oval(250,161,15,4,'#56b6c6');
      bench(76,207);tree(30,203,4);tree(119,198,1);
      box(395,169,54,39,wood);
      for(let i=0;i<2;i++){r(398,173+i*16,48,14,ink);for(let j=0;j<10;j++)r(400+j*4,175+i*16,3,11,[gold,'#cf6761','#6db6a8'][j%3]);}
      box(390,164,64,9,'#33726a');
    }else{
      ['#c05050','#27887f','#855393'].forEach((color,i)=>stall(87+i*163,138,color,i));
      for(const x of [100,400]){
        bench(x,213);bench(x,238);box(x-36,206,72,25,wood);
        for(let i=0;i<3;i++)r(x-34,208+i*7,68,6,'#d79a5a');
        oval(x,217,11,5,'#fff0ca');oval(x,217,7,3,gold);
      }
      // Between stalls, two crossing ribbons of pastel paving.
      for(const side of [-1,1])for(let i=0;i<62;i++){
        r(250+side*(82-i)+Math.sin(i*.22)*3,146+2*i,6,2,'#c78b67');
        r(250+side*(91-i)+Math.sin(i*.22)*3,146+2*i,4,2,'#819881');
      }
      for(let i=0;i<500;i+=2){
        const y=78+7*Math.sin(i*.034);
        r(i,y,2,1,ink);
        if(i%14===0)for(let k=0;k<8;k++)r(i+k/2,y+k,8-k,1,[gold,'#e06258','#56a8ab'][i%3]);
      }
    }
    for(let i=0;i<2;i++){
      const x=i?356:0;
      box(x,270,144,50,'#589265');
      for(let j=0;j<5;j++)tree(x+9+j*30,297+j%2*12,i+j);
    }
  }
  if(key==='lake'){
    for(let i=0;i<100;i++){
      const x=i*191%493,y=182+(i*53)%133;
      if((y<249 && (x<130||x>370||Math.abs(x-250)<45))||Math.abs(x-250)<35)continue;
      r(x,y,1,3,'#477c57');r(x+2,y-1,1,3,'#528861');
      if(i%3===0)r(x-1,y-1,3,2,i%2?'#ffda87':'#ffafa1');
    }
    for(let i=0;i<17;i++){
      const x=i*97%494,y=132+i*23%36;
      if(x>149&&x<351)continue;
      oval(x,y,5,2,'#307565');oval(x,y-1,4,2,'#85bb6f');
      if(i%2===0)oval(x+2,y-3,2,2,'#fbb8ae');
    }
  }else{
    for(let i=0;i<6;i++){
      const x=i<3?48+i*29:392+(i-3)*29;
      oval(x,275,15,6,'#24544a');
      for(let k=0;k<7;k++)oval(x+k*4-12,272-(k*5)%6,2,2,k%2?'#ffd977':'#fa8582');
    }
  }
  for(const x of lamps){
    box(x-3,139,7,51,ink);box(x-7,132,15,18,gold);r(x-4,135,8,11,'#ffe8b4');box(x-10,129,21,6,ink);
  }
  c.restore();
}

export function animateDistrict(g:Phaser.GameObjects.Graphics,key:District,t:number,occupied:Set<number>,elapsed:ReadonlyMap<number,number>|undefined,sky:Parameters<FloorKit['animate']>[5]){
  const night=1-(sky?.daylight??1);
  const rect=(x:number,y:number,w:number,h:number,color:number,alpha=1)=>g.fillStyle(color,alpha).fillRect(Math.round(x)*2,Math.round(y)*2,w*2,h*2);
  const oval=(x:number,y:number,w:number,h:number,color:number,alpha=1)=>g.fillStyle(color,alpha).fillEllipse(x*2,y*2,w*2,h*2);
  if(key==='lake'){
    const feeder=[0,1,2,3].find(i=>occupied.has(i));
    const baitX=[208,289,87,413][feeder??0],baitY=feeder!==undefined&&feeder>=2?151:97;
    const approach=feeder===undefined?0:Math.min(1,(elapsed?.get(feeder)??0)/4500);
    if(feeder!==undefined)for(let j=0;j<4;j++){
      const p=(t/1800+j/4)%1;
      rect(baitX+12*Math.sin(j*5)*p,baitY+(1-p)*31-20*Math.sin(p*Math.PI),2,2,0xffed8a);
    }
    for(let i=0;i<4;i++){
      const u=t/5200+i*.37;
      const x=(223+115*Math.sin(u)-i*12)*(1-approach)+approach*(baitX+(i-1.5)*18+3*Math.sin(u*5));
      const y=(88+11*Math.cos(u)+i*5)*(1-approach)+approach*(baitY-6*Math.cos(i*3));
      const d=approach>.4?(x<baitX?1:-1):Math.sign(Math.cos(u));
      oval(x,y+4,24+3*Math.sin(t/300),4,0xd0fafa,.43);
      oval(x,y,13,7,0xf5edd4);oval(x+d*5,y-4,7,7,i?0xc58951:0x235847);
      rect(x+d*9-1,y-4,3,2,0xffb44c);rect(x+d*6,y-6,1,1,0x233246);
    }
    for(let i=0;i<20;i++)rect(18+i*91%468,70+i*13%40,6+4*Math.sin(t/700+i),1,0xd5fdff,.6);
  }else{
    function vehicle(x:number,y:number,color:number,bus=false){
      const w=bus?76:37;
      oval(x+w/2,y+1,w+6,7,0x172235,.55);
      rect(x,y-20,w,21,0x202c42);rect(x+1,y-19,w-2,18,color);
      rect(x+2,y-19,w-4,2,0xffffff,.65);
      for(let j=0;j<(bus?7:3);j++)rect(x+3+j*10,y-16,8,8,0x284759);
      rect(x+2,y-7,w-4,2,0xffda86);
      for(const dx of [7,w-7]){oval(x+dx,y,8,8,0x172130);oval(x+dx,y,4,4,0x9397ac);}
      rect(x+w-3,y-5,3,3,0xffe598);rect(x,y-5,2,3,0xff6253);
      if(bus){
        const progress=Math.min(1,Math.max(0,Math.min((t%20000-5400)/600,(10200-t%20000)/600)));
        rect(x+53,y-16,13,15,0x283548);rect(x+59-6*progress,y-16,2,15,0xd6ebea);
        if(progress>.7)rect(x+53,y,13,2,0xffdb96);
      }
    }
    const phase=t%20000;
    vehicle(phase<5400?-85+phase/5400*154:69+Math.max(0,phase-10200)/9800*450,65,0x188885,true);
    vehicle(530-t/24%600,40,0xb35245);
    vehicle(530-(t/24+240)%600,40,0x467caa);
    if(key==='market'){
      for(let j=0;j<3;j++){
        const serving=occupied.has(j)||occupied.has(j+3);
        const x=87+163*j+(serving?(occupied.has(j)?-16:16):Math.round(6*Math.sin(t/2100+j)));
        const skin=[0xd79c68,0x8d523d,0xf0bd88][j];
        rect(x-6,111,13,10,0xf6db9a);rect(x-4,112,9,9,[0xa34c41,0x206759,0x663971][j]);
        rect(x-5,101,11,10,skin);rect(x-6,99,13,4,0x462738);
        rect(x-3,106,1,2,0x362533);rect(x+2,106,1,2,0x362533);
        rect(x-7,101,15,2,0xffd397);
        for(const d of [-1,1])rect(x+d*7-1,115+(serving?Math.cos(t/280)*4:0),3,4,skin);
      }
    }
    if(key==='plaza'){
      for(let j=0;j<12;j++){
        const p=(t/950+j/6)%1;
        const x=250+(j<6?1:-1)*p*27;
        rect(x,161+23*p-16*Math.sin(Math.PI*p),2,3,0xaef5fc);
        oval(x,184+3*Math.sin(t/500+j),6,1,0xd3ffff,.55);
      }
      for(let j=0;j<6;j++)rect(249,160-(t/45+j*3)%14,3,3,0xc3fafa);
      if(occupied.has(7))rect(404+4*Math.floor(t/800%9),177,4,10,0xffed86);
    }
  }
  for(const x of lamps){
    oval(x,184,78,41,0xffc063,.28*night);
    for(let i=0;i<4;i++)oval(x,142,19+i*8,19+i*8,0xffc864,night*.12);
  }
  for(const i of occupied){
    const time=elapsed?.get(i)??0;
    if(key==='market' && i<6){
      const x=[68,229,399,113,274,442][i],y=134-Math.min(5,time/250);
      rect(x-5,y,10,9,0xf7ca77);rect(x-3,y-3,6,3,0x805333);
      oval(x,y-1,6,4,[0xd34547,0xffde89,0xf08ebd][i%3]);
    }
    if((key==='plaza'&&(i===2||i===3))||(key==='market'&&i>=6)){
      const x=key==='market'?(i===6?110:410):(i===2?379:421),y=key==='market'?220:133;
      rect(x-3,y-7,7,7,0xfff1cc);rect(x-3,y-7,7,2,0x583439);
      for(let k=0;k<4;k++)rect(x+Math.sin(time/280+k)*2,y-8-(time/160+k*3)%13,2,2,0xffffff,.65);
    }
    if(key==='lake'&&i<4){
      const x=[208,289,87,413][i],y=i<2?103:163;
      g.lineStyle(2,0xcafafa,.66).strokeEllipse(x*2,y*2,10+(time/30)%44,4+(time/60)%20);
    }
  }
}
