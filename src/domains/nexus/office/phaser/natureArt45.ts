import {parkMotion} from './petMotion';
import type Phaser from 'phaser';
import type {NatureKey} from '../nature45';
import type {FloorKit} from '../floorKit';

const wood='#8d4b39',ink='#273342',honey='#f8c672',ivory='#fff2cb',sage='#407759',red='#ba3c3a';
const telescopes=[92,194,306,408];
const lanterns=[70,196,304,430];
const {sin,cos,PI,round,abs}=Math;

export function paintNature(c:CanvasRenderingContext2D,key:NatureKey){
  c.save();c.scale(2,2);c.imageSmoothingEnabled=false;
  const r=(x:number,y:number,w:number,h:number,col:string)=>{
    c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h));
  };
  const oval=(x:number,y:number,w:number,h:number,col:string)=>{
    for(let j=-h;j<=h;j++){
      const d=round(w*Math.sqrt(1-j*j/(h*h)));
      r(x-d,y+j,2*d+1,1,col);
    }
  };
  const box=(x:number,y:number,w:number,h:number,col:string)=>{
    r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,col);r(x+1,y+1,w-2,1,'#fffadd7d');
  };
  const shade=(x:number,y:number,w:number)=>oval(x+4,y,w,round(w/4),'#19293945');
  function bench(x:number,y:number){
    shade(x,y,32);
    for(const d of [-24,21])r(x+d,y-20,4,23,ink);
    for(let i=0;i<3;i++)box(x-30,y-22+i*7,60,8,i===2?'#d08d59':'#a15d3e');
  }
  function tree(x:number,y:number,blossom=false){
    const palette=blossom?['#813751','#ce6574','#fd9b9a','#ffe3bf']:['#19444a','#28654f','#589750','#acd477'];
    shade(x,y,25);box(x-4,y-42,10,42,wood);
    for(let i=0;i<15;i++)r(x-i,y-6-i*2,5,3,wood);
    for(const [dx,dy,s] of [[0,0,23],[16,3,13],[-14,5,15],[3,-12,15]]){
      const u=x+dx,v=y-37+dy;
      oval(u,v,s+1,s,ink);oval(u,v,s,s-1,palette[0]);
      oval(u-1,v-3,s-2,s-3,palette[1]);oval(u-2,v-6,s-4,s-6,palette[2]);
      for(let n=0;n<11;n++)r(u+sin(n*4)*s*.6,v-7+cos(n)*s*.46,3,2,palette[3]);
    }
  }
  function palm(x:number,y:number){
    shade(x,y,27);
    for(let i=0;i<14;i++)box(x-3+sin(i*.3)*5,y-i*4,7,6,'#b87944');
    for(let m=0;m<7;m++){
      for(let i=0;i<29;i++){
        const u=x-6+i*cos(m*1.8),v=y-51-i*(.5+.65*sin(m*1.8))+.024*i*i;
        r(u,v,4,9-i*.22,'#205956');r(u-1,v-1,4,5-i*.13,m%2?'#80bc5b':'#44a264');
      }
    }
    oval(x-5,y-45,4,4,wood);oval(x+1,y-46,3,3,wood);
  }
  c.clearRect(0,0,500,320);
  const sand=key==='beach';
  r(0,30,500,290,sand?'#f1cf96':'#77a765');
  for(let i=0;i<1800;i++){
    const x=i*107%499,y=32+(i*61+i*i)%288;
    r(x,y,3,1,i%2?'#fff5be39':'#29395024');
  }
  if(key==='zen'||key==='petpark'){
    for(let j=0;j<11;j++){
      const x=250+sin(j*.71)*8,y=60+j*25;
      oval(x,y,34,16,'#c2ac85');oval(x,y-1,32,14,'#e5cfa5');
    }
    for(let i=0;i<28;i++)tree(i*19,52+i%4*4,key==='zen'&&i%5<3);
    for(const x of [22,478]){
      tree(x,133,key==='zen');tree(x,268,true);tree(x,305);
    }
    for(let i=0;i<70;i++){
      const x=(i*53)%496,y=67+i*37%240;
      if(abs(x-250)<42)continue;
      r(x,y,2,4,sage);r(x-1,y-2,4,3,i%2?ivory:'#ffd573');
    }
  }
  if(key==='zen'){
    for(const x of [139,361]){
      bench(x,247);
      for(const [dy,rx,ry,col] of [[0,80,51,sage],[-2,78,49,'#9fa682'],[-1,74,46,'#215562'],[2,71,42,'#2d878b'],[6,66,37,'#50ac9d']] as const)
        oval(x,132+dy,rx,ry,col);
      for(let i=0;i<29;i++){
        const a=2*PI*i/29,u=x+77*cos(a),v=132+48*sin(a);
        oval(u,v,7,4,'#486564');oval(u-1,v-2,6,3,'#adb399');r(u-2,v-4,4,1,ivory);
      }
      for(let i=0;i<9;i++){
        const u=x+46*sin(i*2.72),v=101+5*i;
        oval(u,v,6,3,'#286359');oval(u,v-1,5,2,'#87c35c');
        if(i%3===0)oval(u,v-3,3,2,'#ffd1cc');
      }
    }
    for(let i=0;i<22;i++){
      const y=73+i*5,d=round(4*sin(i*PI/22));
      r(216-d,y,68+2*d,5,wood);r(217-d,y,66+2*d,4,'#d98a56');
      for(const x of [216-d,280+d])box(x,y-10,5,12,red);
      if(i%5===0)for(const x of [216-d,280+d]){box(x-1,y-17,8,18,red);box(x-1,y-18,8,4,honey);}
    }
    for(const x of [219,276])box(x,21,8,48,red);
    box(198,11,104,10,ink);r(201,18,98,6,red);box(207,30,86,6,red);box(244,20,12,15,honey);
    for(const x of lanterns){
      const y=x===70||x===430?187:222;
      box(x-6,y-4,13,5,'#83877a');box(x-3,y-18,7,15,'#85887f');box(x-6,y-28,13,13,honey);
      for(let i=0;i<7;i++)r(x-10+i,y-29-i,21-2*i,1,ink);
      r(x-4,y-25,9,5,ivory);
    }
  }
  if(key==='lookout'){
    r(0,30,500,94,'#b7d8d6');
    for(let i=0;i<3;i++)for(let x=0;x<500;x++){
      const h=47+23*i+16*sin(x*.028+i*3)+8*sin(x*.051+i)+3*sin(x*.17);
      r(x,h,1,132-h,['#7594a2','#55758b','#325e66'][i]);
      if(i===0&&h<42)r(x,h,1,42-h,'#dee5d9');
      if(i===2)for(let j=0;j<4;j++)if((x+13*j)%19===0)r(x,108+j*5,2,1,honey);
    }
    for(let i=0;i<65;i++){
      const x=(i*53)%500,y=93+i*7%15;
      r(x,y,6,110-y,'#385064');r(x,y,5,1,'#72949a');r(x+1,y+2,2,1,honey);
    }
    for(let i=0;i<18;i++){
      const y=132+i*11;
      for(let x=i%2?-38:0;x<500;x+=76)box(x,y,77,12,i%3?'#ab7452':'#b98058');
    }
    for(let x=0;x<500;x+=25)box(x,107,5,27,wood);
    box(0,106,500,5,honey);box(0,121,500,4,wood);
    for(const x of telescopes){
      shade(x,159,11);
      for(let j=0;j<20;j++)for(const d of [-1,1])r(x+d*j*.5,138+j,3,2,ink);
      box(x-4,127,9,16,'#a3afae');
    }
    for(const x of [90,410])bench(x,248);
    tree(20,202);tree(479,202);
    for(const x of [16,469]){
      box(x,170,14,28,wood);box(x-3,166,20,7,honey);
      for(let d=0;d<9;d++)oval(x+7+6*sin(d*2.4),162+d%5,3,3,d%2?'#f96a68':ivory);
    }
    for(const radius of [31,27,23]){
      for(let j=0;j<95;j++){
        const a=j*PI/47;r(250+radius*cos(a),219+.66*radius*sin(a),2,2,radius===27?ivory:wood);
      }
    }
    for(let i=0;i<21;i++){
      r(250-i*.43,197+i,i*.43+1,1,ivory);r(250,197+i,i*.43+1,1,wood);
      r(250-i*.43,239-i,i*.43+1,1,wood);r(250,239-i,i*.43+1,1,ivory);
      r(219+i*1.5,219-i*.30,2,i*.60+1,wood);r(281-i*1.5,219-i*.30,2,i*.60+1,ivory);
    }
    oval(250,219,4,3,ink);oval(250,218,3,2,honey);
  }
  if(key==='beach'){
    r(0,30,500,82,'#27799d');
    for(let x=0;x<500;x++){
      const y=108+4*sin(x*.044)+2*cos(x*.12);
      r(x,50,1,y-50,'#2ba3b4');r(x,79,1,y-79,'#65c7bb');
      r(x,y-7,1,10,'#a2e1c8');r(x,y,1,4,ivory);
    }
    for(const x of [21,479]){
      for(let d=0;d<3;d++){
        const u=x+(d-1)*13;
        oval(u,277+4*d,6,22,ink);oval(u,277+4*d,5,21,[red,'#1ea7bd',honey][d]);
        r(u-1,260+4*d,2,35,ivory);r(u-5,280+4*d,11,2,ivory);
      }
    }
    for(const x of [101,399]){
      for(const d of [-20,20]){
        shade(x+d,202,16);box(x+d-12,158,24,44,wood);box(x+d-10,160,20,40,ivory);
        for(let j=0;j<4;j++)r(x+d-8,164+8*j,16,4,x===101?red:'#269ca3');
      }
      box(x-2,132,5,60,wood);oval(x,135,44,18,ink);
      for(let j=-42;j<=42;j++){
        const h=round(17*Math.sqrt(1-(j/43)**2));r(x+j,135-h,1,h*2,Math.floor((j+42)/12)%2?ivory:x===101?red:'#247984');
      }
      oval(x,133,5,4,honey);oval(x,258,21,9,wood);oval(x,255,21,8,'#c78149');
    }
    for(const x of [21,477]){palm(x,170);palm(x,298);}
    oval(250,194,43,9,'#d7ac77');box(280,182,10,12,red);
  }
  if(key==='petpark'){
    for(const x of [126,374]){
      oval(x,116,61,31,'#588956');oval(x,114,59,30,'#aac961');
      bench(x<200?129:371,235);
      for(let j=0;j<3;j++)box(x-26+22*j,86,8,15,j%2?ivory:'#ea7c43');
    }
    for(const x of [28,472]){
      const y=261;
      shade(x,y,15);box(x-7,y-4,14,4,red);box(x-5,y-21,10,19,red);
      box(x-9,y-16,18,6,red);box(x-6,y-23,12,6,red);r(x-2,y-19,2,12,ivory);
      oval(x,y+14,10,4,wood);oval(x,y+12,10,4,'#da805e');oval(x,y+12,8,3,'#85dae9');
    }
    for(const x of [363,383])box(x,103,5,30,ivory);
    box(357,112,36,6,'#e05d4d');box(210,106,80,24,wood);
    for(let j=0;j<7;j++)r(212+j*11,108,10,20,j%2?honey:'#f4a65f');
  }
  c.restore();
}
export function animateNature(g:Phaser.GameObjects.Graphics,key:NatureKey,t:number,busy:Set<number>,elapsed?:ReadonlyMap<number,number>,sky?:Parameters<FloorKit['animate']>[5]){
  const night=1-(sky?.daylight??1);
  const dot=(x:number,y:number,w:number,h:number,col:number,alpha=1)=>g.fillStyle(col,alpha).fillRect(round(x)*2,round(y)*2,w*2,h*2);
  const oval=(x:number,y:number,w:number,h:number,col:number,alpha=1)=>g.fillStyle(col,alpha).fillEllipse(x*2,y*2,w*4,h*4);
  const time=(i:number)=>elapsed?.get(i)??t;
  if(key==='zen'){
    for(const [j,x] of [139,361].entries()){
      for(let i=0;i<5;i++){
        const u=t/1900+i*1.25+j*3.14;
        const feed=busy.has(j);
        const a=x+(feed?18:42)*sin(u),b=(feed?157:135)+(feed?7:20)*cos(u);
        const dir=Math.sign(cos(u));
        oval(a,b+2,7,3,0x183e55,.34);oval(a,b,6,3,0xffedca);oval(a+dir*2,b,3,3,i%2?0xffab39:0xea5434);
        dot(a-dir*8,b+sin(t/120+i)*2,3,3,0xff8742);dot(a+dir*4,b-1,1,1,0x172332);
        if(feed)dot(x+10*sin(u),169+time(j)/250%8,2,1,0xffde8e);
      }
      if(busy.has(2+j))oval(j?304:195,130+12*j,5+time(j+2)/200%7,3,0xffffff,.3);
      if(busy.has(4+j))oval(x,261,18+2*sin(t/500),4,0xffdd74,.4);
    }
    for(const x of lanterns)oval(x,x===70||x===430?164:199,22,22,0xffcb57,.06+night*.37);
    for(let i=0;i<31;i++)dot(i*97%500+7*sin(t/560+i),((t/66+i*71)%300),2,2,0xffc3c6);
  }
  if(key==='lookout'){
    for(let i=0;i<4;i++){
      const x=telescopes[i],turn=busy.has(i)?sin(time(i)/890):i%2?1:-1;
      const u=x+14*turn,v=115+5*abs(turn);
      g.lineStyle(15,0x243343).lineBetween(2*x,266,2*u,2*v);
      g.lineStyle(8,0xc8dbd8).lineBetween(2*x,266,2*u,2*v);
      oval(u,v,6,5,0x283247);oval(u,v,4,3,0x69d6df);
      if(busy.has(i))oval(u-1,v-1,2,2,0xffffff);
    }
    if(busy.has(4)&&time(4)%3500<200)oval(250,129,8,8,0xfff4da,.7);
    for(const [i,x] of [90,410].entries())if(busy.has(5+i))dot(x-5,249,10,5,0xffefca);
    for(let i=0;i<3;i++){
      const x=(t/146+i*153)%530-15,y=49+19*sin(t/3500+i*4);
      oval(x,y,8,10,[0xe96a43,0xf3b455,0xc45b69][i]);oval(x,y,3,10,0xffdd99);dot(x-3,y+11,6,4,0x714a3b);
    }
  }
  if(key==='beach'){
    for(let j=0;j<3;j++){
      const x=(t/(136+j*23)+j*177)%550-25,y=50+j*13+sin(t/580+j);
      oval(x,y+1,15,2,0xffffff,.5);
      dot(x-10,y-3,20,3,0x374761);dot(x-7,y,14,2,0x93563c);dot(x,y-21,1,18,0x614345);
      for(let k=0;k<13;k++){dot(x+2,y-18+k,1+k*.6,1,0xffecbb);dot(x-1-k*.7,y-18+k,1+k*.7,1,[0xe66450,0xffc545,0x528ebd][j]);}
    }
    for(let i=0;i<72;i++)dot(i*79%500,40+(i*43+t/146)%62,8,1,0xe4ffed,.68);
    for(const [i,x] of [82,122,378,418].entries())if(busy.has(i))oval(x,198,6,3,0x65cbc6);
    for(let j=0;j<3;j++){
      const h=busy.has(4)?8+Math.min(21,time(4)/180)+j%2*6:8;
      const x=225+j*17;
      dot(x,194-h,16,h,0xd69654);dot(x,194-h,12,h,0xf6c071);
      for(let k=0;k<3;k++)dot(x+k*6,190-h,4,5,0xffdf90);
      dot(x+5,197-h,4,6,0x8c5038);
    }
    for(const [i,x] of [186,314].entries())if(busy.has(i+5))for(let j=0;j<9;j++)dot(x+j*3-13,120-abs(sin(t/260+j*.32))*8,2,2,0xffffff);
    for(const [i,x] of [98,402].entries())if(busy.has(i+7)){oval(x,253,6,6,0x819441);dot(x,243,1,7,0xf95e62);}
  }
  if(key==='petpark'){
    for(const [i,u] of [126,374,250,128,372].entries()){
      const active=busy.has(i);
      const {phase:p,dx,dir:d,stride}=parkMotion(i,time(i),active);
      const x=u+dx,ground=[128,131,123,258,258][i];
      const jump=active&&i===1?19*Math.pow(cos(p),6):0;
      const y=ground-jump;
      if(active&&i===0)oval(126+sin(p+.32)*48,124-8*abs(cos(p)),2,2,0xe14b42);
      const coat=[0xe19241,0xfce1ac,0x4a4146,0xcd6146,0x996c54][i];
      const sx=.64/(g.scaleX||1);
      const mark=(a:number,b:number,w:number,h:number,color:number)=>
        dot(x+(d===1?a:-a-w)*sx,y+b*.64,w*sx,h*.64,color);
      oval(x,ground,10*sx,1.5,0x243243,.28);
      for(const side of [-1,1])mark(side*5-1+side*stride*2,-6-Math.max(0,side*stride*3),3,6,coat);
      oval(x,y-4.5,8*sx,3,coat);oval(x+d*6*sx,y-7,6*sx,3.7,coat);
      mark(2,-17,3,7,0x45312c);mark(8,-12,2,2,0x181b25);
      mark(10,-9,3,2,0x283140);mark(-11,-12+sin(t/(active?80:260))*3,4,6,coat);
      if(active&&i>=2){dot(x-2,y-24,6,3,0xf45365);dot(x,y-21,2,2,0xf45365);}
    }
  }
}
