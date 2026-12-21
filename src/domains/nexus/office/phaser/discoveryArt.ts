import {clubMotion} from './petMotion';
import type Phaser from 'phaser';

type G=Phaser.GameObjects.Graphics;
const ink='#243045',gold='#efbd6c',ivory='#fff1ce',smoke='#19263a44',navy='#15223e';
export function drawDiscovery(ctx:CanvasRenderingContext2D,night:boolean){
  ctx.save();
  const r=(x:number,y:number,w:number,h:number,c:string)=>{
    ctx.fillStyle=c;ctx.fillRect(Math.round(x/2)*2,Math.round(y/2)*2,w,h);
  };
  const frame=(x:number,y:number,w:number,h:number,c:string)=>{
    r(x,y,w,h,ink);r(x+2,y+2,w-4,h-4,c);
  };
  function ellipse(x:number,y:number,w:number,h:number,c:string){
    for(let i=-h;i<=h;i+=2){
      const a=Math.round(w*Math.sqrt(1-(i/h)**2)/2)*2;
      r(x-a,y+i,2*a,2,c);
    }
  }
  function plant(x:number,y:number){
    ellipse(x,y,28,6,smoke);
    frame(x-16,y-26,32,26,'#b76d54');r(x-10,y-22,6,18,'#efa06c');
    frame(x-20,y-32,40,10,'#ffbb78');
    for(let i=0;i<11;i++){
      const a=i*2.4;
      const dx=20*Math.cos(a),dy=-44+14*Math.sin(a)-i*2;
      ellipse(x+dx,y+dy,14,12,'#254944');
      ellipse(x+dx-2,y+dy-4,12,10,i%2?'#4b9567':'#89b069');
      r(x+dx-6,y+dy-8,8,4,'#cadd88');
    }
  }
  r(0,76,1000,564,night?'#1c2843':'#976e58');
  for(let j=0;j<28;j++)for(let x=j%2?-60:0;x<1000;x+=120){
    const y=76+j*21;
    r(x,y,118,20,night?['#364369','#38466b','#39486d'][j%3]:['#ce9a6a','#d8a675','#dfaf7b'][j%3]);
    r(x,y,118,2,'#fff7d422');r(x+8+(j%4)*14,y+10,22,2,'#12274016');
  }
  if(night){
    for(let y=0;y<220;y+=2)r(0,y,1000,2,'rgb('+(9+y*.21)+','+(13+y*.23)+','+(32+y*.46)+')');
    for(let i=0;i<105;i++){
      const x=(i*197)%1000,y=(i*43)%80;
      r(x,y,i%7?2:4,2,i%4?'#a6b5f6':'#fff2d2');
    }
    for(let x=0;x<1000;x+=4){
      const y=Math.floor(28+26*Math.sin(x/172));
      r(x,y,4,40,'#ad77fa0d');r(x,y+9,4,18,'#77cafa0f');
    }
    for(let i=0;i<241;i++){
      const x=(i*271)%1000,y=80+((i*i*31+i*9)%124);
      r(x,y,2,2,i%3?'#b7caff':'#ffde9e');
    }
    const stretch=ctx.getTransform?.().a||1;
    ctx.save();ctx.translate(508,0);ctx.scale(1/stretch,1);ctx.translate(-508,0);
    ellipse(508,139,54,54,'#eee8d813');ellipse(508,139,46,46,'#fffaf117');
    ellipse(508,139,38,38,'#ddd4c7');ellipse(504,135,34,34,'#fff1d7');
    for(const [dx,dy,a] of [[-18,8,9],[10,-18,6],[19,5,4],[-15,-15,5],[8,20,6]])ellipse(506+dx,137+dy,a,a,'#d6c8b5');
    ctx.restore();
    for(let x=0;x<1000;x+=8){
      const h=Math.round(22+12*Math.sin(x/37)+6*Math.cos(x/13));
      r(x,220-h,8,h,'#1a264c');r(x,226-h/2,8,h/2,navy);
    }
    ellipse(858,141,15,15,'#bc866f');ellipse(856,138,13,12,'#eab578');
    for(let i=-24;i<=24;i+=2)r(858+i,141-i*.3,3,3,'#fff0be');
    r(224,113,18,3,ivory);r(231,106,3,17,ivory);
    for(const x of [0,1000]){
      r(x-8,0,16,220,ink);r(x-6,0,4,220,'#8190ac');r(x+2,0,2,220,gold);
    }
    frame(0,208,1000,14,'#747d99');r(0,210,1000,2,ivory);
    for(const x of [230,500,770]){
      ellipse(x,314,94,53,navy);ellipse(x,314,89,48,gold);ellipse(x,314,86,45,'#495779');
      ellipse(x,314,72,34,navy);ellipse(x,314,69,31,'#283854');
      for(let j=0;j<24;j++)r(x+78*Math.cos(j*Math.PI/12),314+39*Math.sin(j*Math.PI/12),4,4,j%3?ivory:gold);
      for(const d of [-1,0,1])for(let i=0;i<28;i++){
        const u=x+d*i,v=282+i*2;
        r(u-4,v,10,2,ink);r(u-2,v,4,2,i<16?'#e5bb87':'#a09083');
      }
      frame(x-14,268,28,22,'#8b95a2');
    }
    for(const x of [154,846]){
      r(x-86,488,174,70,smoke);
      frame(x-88,469,176,80,'#212944');frame(x-84,473,168,58,'#707b94');
      for(let i=0;i<3;i++){
        frame(x-76+52*i,480,48,42,navy);
        for(let a=0;a<20;a++)r(x-72+52*i+(a*17)%37,484+(a*a*3)%33,2,2,i===1?gold:'#6bcfd4');
        r(x-70+52*i,534,34,4,i===1?gold:'#88e3d8');
      }
    }
    for(const x of [0,910]){
      frame(x,220,90,254,'#182239');
      for(let i=0;i<4;i++){
        frame(x+10,228+i*60,70,54,'#5c687a');r(x+18,250+i*60,54,12,ink);r(x+26,252+i*60,36,4,gold);
      }
    }
    ellipse(500,492,108,66,navy);ellipse(500,492,104,62,'#b98759');ellipse(500,492,101,59,'#263356');
    for(let i=0;i<8;i++)for(let j=0;j<19;j++){
      const a=i*Math.PI/4;
      ellipse(500+j*4*Math.cos(a),492+j*2.7*Math.sin(a),10-j/2,6-j/3,i%2?'#9caac4':gold);
    }
  }else{
    frame(0,76,1000,94,'#45695b');
    for(let x=4;x<1000;x+=16)r(x,78,2,84,'#9ac38466');
    r(0,154,1000,10,'#804938');r(0,154,1000,2,ivory);
    for(const x of [240,760]){
      ellipse(x,272,148,90,'#775347');ellipse(x,272,144,86,ivory);
      ellipse(x,272,138,80,x===240?'#55998a':'#bb7862');
      ellipse(x,274,118,66,'#ffffff13');
      ellipse(x,280,28,18,'#fff1ce60');
      for(let j=0;j<4;j++)ellipse(x-30+20*j,256+Math.abs(j-1.5)*10,8,8,'#fff1ce60');
      for(let i=-1;i<=1;i++){
        const u=x+66*i;
        frame(u-28,86,56,56,'#a1693c');frame(u-24,90,48,48,ivory);
        ellipse(u,116,17,15,i?'#734c42':'#bc8051');
        for(const d of [-1,1]){
          r(u+d*14-4,100,8,12,'#644136');r(u+d*6-2,110,4,6,ink);
        }
        ellipse(u,122,9,5,'#f4cda1');r(u-3,118,6,4,ink);
      }
      const b=x===240?186:814;
      ellipse(b,459,54,20,smoke);
      for(const side of [-1,1]){
        const u=b+side*23;
        frame(u-20,448,40,20,side===1?'#e19059':'#638cad');
        ellipse(u,448,19,9,ivory);ellipse(u,448,15,6,side===1?'#844730':'#6bbcc7');
        for(let i=0;i<4;i++)r(u-10+i*6,446+i%2*4,4,3,side===1?gold:ivory);
      }
    }
    for(const x of [0,912]){
      frame(x,164,88,352,'#8d6047');
      for(let j=0;j<4;j++){
        const y=176+j*84;
        frame(x+8,y,72,72,'#493745');
        for(let i=0;i<3;i++){
          frame(x+12+i*22,y+20,20,44,['#b67265','#409a88','#dbac61'][i]);
          r(x+16+i*22,y+34,12,10,ivory);
        }
      }
    }
    for(const x of [0,690]){
      frame(x,568,310,72,'#714d46');
      for(let i=0;i<4;i++){
        const u=x+i*76+40;
        ellipse(u,602,34,26,ink);ellipse(u,600,32,24,i%2?'#ce8561':'#83b0a1');ellipse(u,600,24,16,'#f5d4a7');
      }
    }
    ellipse(500,281,86,74,smoke);frame(434,215,132,110,'#be754b');
    for(let y=222;y<320;y+=12)r(438,y,124,2,'#85523e');
    ellipse(500,277,32,32,'#392e36');r(468,277,64,46,'#392e36');
    for(let i=0;i<23;i++){
      r(496-i*3,154+i*2,8,20,ink);r(498+i*3,154+i*2,8,20,ink);
      for(const d of [-1,1])r(498+i*3*d,156+i*2,6,14,'#df7554');
    }
    frame(428,212,144,12,'#ffb76b');frame(468,228,64,18,ivory);
    for(let j=0;j<4;j++)r(478+j*12,234,8,6,'#875744');
    plant(398,164);plant(602,164);plant(110,154);plant(890,154);
  }
  ctx.restore();
}

function pet(g:G,t:number,x:number,y:number,cat:boolean,active:boolean,coat:number,flip:number,moving:boolean){
  const sx=.57/(g.scaleX||1),sy=.57;
  const hop=active?Math.sin(t/93):Math.sin(t/440);
  const r=(dx:number,dy:number,w:number,h:number,c:number)=>{
    g.fillStyle(c).fillRect(Math.round(x+sx*(flip===1?dx:-dx-w)),Math.round(y+sy*dy),w*sx,h*sy);
  };
  const line=0x312d3c, pale=0xffebc7;
  g.fillStyle(0x182334,.26).fillEllipse(x,y,40*sx,10*sy);
  for(const d of [-1,1]){
    const lift=moving?Math.max(0,Math.round(Math.sin(t/(active?93:155))*d*5)):0;
    r(10*d-4,-10-lift,8,12,line);r(10*d-2,-7-lift,5,7,pale);
  }
  y+=Math.round(hop);
  for(let i=0;i<8;i++){
    const rise=i*(cat?3:1.5)+Math.sin(t/(active?72:220))*i*.6;
    r(-15-i,-13-rise,7,7,line);r(-14-i,-12-rise,5,5,i<6?coat:pale);
  }
  r(-16,-19,31,13,line);r(-14,-17,27,10,coat);r(-12,-16,9,4,pale);
  r(3,-15,16,7,line);r(5,-14,13,4,cat?0x40aeb4:0xda5257);r(10,-11,4,4,0xffcb63);
  r(0,-32,24,19,line);r(2,-30,20,15,coat);
  for(const u of [0,18]){
    if(cat){
      r(u,-37,6,9,line);r(u+2,-35,2,6,0xf59593);
      r(u+3,-20,6,1,pale);
    }else{
      r(u-2,-30,10,14,line);r(u,-29,6,11,0x71463c);
    }
  }
  for(const u of [8,16])r(u,-25,3,t%3700<130?1:4,line);
  r(9,-20,10,5,pale);r(12,-21,4,3,line);
  if(active&&!cat)r(13,-16,4,4,0xee7b7c);
}

export function animatePets(g:G,t:number,occupied:Set<number>,_online?:boolean,elapsed?:ReadonlyMap<number,number>){
  for(let i=0;i<4;i++){
    const cat=i%2===1,active=occupied.has(i);
    const visit=elapsed?.get(i)??t,phase=active?visit:t+1700*i;
    const {dx,dy,dir,moving,u}=clubMotion(i,active?visit:t,active);
    const x=[240,760,186,814][i],y=i<2?282:439;
    const approach=active && i>1 ? Math.max(0,Math.min(1,(visit-4600)/1900)) : 0;
    const petY=y+dy+approach*61;
    pet(g,phase,x+dx,petY,cat,active,[0xcb814a,0xaeabb3,0xe1bb8e,0xe99e51][i],dir,
      moving || (approach>0 && approach<1));
    if(active&&i===0){
      const flight=Math.min(1,u/.46);
      const returning=u>.55;
      const bx=returning?x+dx+dir*9:x-93*flight;
      const by=returning?y+dy-9:y+34-86*flight-38*Math.sin(Math.PI*flight);
      g.fillStyle(0x1e2630,.25).fillEllipse(bx,returning?y+dy:y+34-86*flight,12,4);
      g.fillStyle(0xf4bc51).fillCircle(bx,by,5);
      g.fillStyle(0xfff5ce).fillRect(bx-2,by-3,3,2);
    }
    if(active&&i===1){
      const x0=x+Math.sin(visit/330+.4)*60;
      g.lineStyle(3,0xe5c174).lineBetween(x-12,316,x0,224);
      g.lineStyle(1,0xffebd4).lineBetween(x0,224,x0,243);
      g.fillStyle(0xff94ad).fillEllipse(x0,247,9,15);
    }
    if(active&&i>1){
      const bowl=x+dir*14;
      g.fillStyle(0x375a78).fillEllipse(bowl,448,19,9);
      g.fillStyle(0x80ced4).fillEllipse(bowl,445,19,6);
      if(visit<4600){
        for(let a=0;a<4;a++){
          const f=(visit/1250+a/4)%1;
          g.fillStyle(0xf5b955).fillRect(x+(bowl-x)*f,490-46*f-12*Math.sin(Math.PI*f),4,4);
        }

      }
    }
    if(active && phase%3500<1450){
      const v=petY-30-Math.floor(phase%3500/100);
      g.fillStyle(0xff8291).fillRect(x+dx-6,v,5,5).fillRect(x+dx+1,v,5,5).fillRect(x+dx-4,v+4,8,4).fillRect(x+dx-2,v+8,4,2);
    }
  }
}

export function animateSky(g:G,t:number,occupied:Set<number>,_online?:boolean,elapsed?:ReadonlyMap<number,number>){
  for(let i=0;i<28;i++){
    const x=26+i*34,y=86+(i*61)%105;
    const a=Math.sin(t/650+i)*.43+.55;
    g.fillStyle(0xfbeab9,a).fillRect(x-3,y,8,2).fillRect(x,y-3,2,8);
  }
  // A distant satellite passes above the telescope targets.
  const track = (t%34000)/16000;
  if(track<1){
    const x=Math.round(928-track*860),y=Math.round(97+track*68-36*Math.sin(track*Math.PI));
    g.fillStyle(0x83ade1,.9).fillRect(x-9,y,18,2).fillRect(x-9,y-2,6,6).fillRect(x+4,y-2,6,6);
    g.fillStyle(0xffc076).fillRect(x-2,y-3,5,7);
    if(t%1560<240)g.fillStyle(0xffffff).fillRect(x-1,y-4,3,3);
  }
  const meteor=(t%9000)/1150;
  if(meteor<1)g.lineStyle(2,0xffeaca,Math.sin(meteor*Math.PI)).lineBetween(280+meteor*170,98+meteor*82,326+meteor*170,124+meteor*82);
  for(let i=0;i<3;i++){
    const x=230+i*270,y=278,active=occupied.has(i);
    const sx=[232,508,858][i],sy=[114,139,141][i];
    const aim=active?Math.min(1,(elapsed?.get(i)??t)/3000):0;
    const lock=aim*aim*(3-2*aim);
    const angle=((i-1)*.78+.18)*(1-lock)+Math.atan2(sx-x,y-sy)*lock;
    const s=Math.sin(angle),c=Math.cos(angle);
    g.fillStyle(0x172239).fillCircle(x,y,18);
    for(let n=-10;n<=28;n++){
      const lens=n>21,diam=lens?16:n<0?7:12;
      const u=x+s*n*2,v=y-c*n*2;
      g.fillStyle(0x161f36).fillRect(Math.round(u)-diam,Math.round(v)-diam,diam*2,diam*2);
    }
    for(let n=-10;n<=28;n++){
      const lens=n>21,diam=lens?14:n<0?5:10;
      const u=Math.round(x+s*n*2),v=Math.round(y-c*n*2);
      g.fillStyle(lens?0x56769c:n<0?0x74889c:n%12<3?0xe0a454:0xdce6eb).fillRect(u-diam,v-diam,diam*2,diam*2);
      g.fillStyle(0xffffff,.55).fillRect(u-diam+2,v-diam+2,3,5);
    }
    const u=x+s*56,v=y-c*56;
    g.fillStyle(0x11203a).fillCircle(u,v,12).fillStyle(active?0x74e2e8:0x395980).fillCircle(u,v,9);
    g.fillStyle(0xffffff,.75).fillRect(u-5,v-6,5,3);
    if(active){
      g.lineStyle(2,aim===1?0x8fe2e7:0xffcf74,.75);
      g.lineBetween(u,v,x+Math.tan(angle)*(y-sy),sy);
      for(const a of [-1,1])for(const b of [-1,1]){
        g.lineBetween(sx+a*24,sy+b*24,sx+a*14,sy+b*24);
        g.lineBetween(sx+a*24,sy+b*24,sx+a*24,sy+b*14);
      }
      g.fillStyle(0x93ebfd,.78).fillRect(sx-21,sy+Math.sin(t/490)*19,42,1);
    }
  }
}
