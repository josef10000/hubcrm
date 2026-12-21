import {cupPosition,sip} from '../cafeVisit';
import type Phaser from 'phaser';

const ink='#192333',white='#fff2d3',brass='#ecb56d',shade='#18202f55';
const rows=[86,210],xs=[72,190,310,428],bays=[58,138,362,442];
export function drawAmenities(ctx:CanvasRenderingContext2D,key:string) {
  ctx.save();ctx.scale(2,2);ctx.beginPath();ctx.rect(0,key==='parking'?32:38,500,288);ctx.clip();
  const r=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function f(x:number,y:number,w:number,h:number,c:string,b=ink){
    r(x,y,w,h,b);r(x+1,y+1,w-2,h-2,c);
  }
  function slab(x:number,y:number,w:number,h:number,d:number,top:string,face:string){
    r(x+3,y+d+2,w,h,shade);f(x,y+d,w,h,face);f(x,y,w,h,top);
    r(x+1,y+1,w-2,1,'#ffffff77');r(x+w-4,y+3,3,h+d-4,shade);
  }
  function plant(x:number,y:number){
    r(x-10,y,23,4,shade);f(x-7,y-11,14,13,'#bd714f');f(x-9,y-13,18,5,'#ffbe82');
    for(let i=0;i<13;i++){
      const px=x+Math.round(9*Math.cos(i*2)),py=y-14-i*2;
      r(px-3,py,8,5,'#183e41');r(px-2,py-2,6,5,i%3?'#478562':'#7caa5a');
      r(px-2,py-2,4,1,'#c1d981');
    }
  }
  const stretch=(ctx.getTransform?.().a||2)/2;
  if(key==='cafe'){
    r(0,38,500,282,'#754937');
    for(let y=38;y<320;y+=9)for(let x=y%2?-31:0;x<500;x+=62){
      r(x,y,61,8,(x+y)%3?'#bb8056':'#cd925f');r(x,y,61,1,'#ffe6af66');r(x+7,y+3,16,1,'#7040393d');
    }
    // Woven mats and counter light stay below the collision-free walking surface.
    for(const x of [164,336]){
      f(x-36,192,72,80,'#375754','#603d37');
      f(x-34,194,68,76,'#395351','#dda35c');
      for(let row=196;row<269;row+=4){
        r(x-32,row,64,1,'#a6b28332');
        for(const side of [-31,29])r(x+side,row,2,2,'#e9b976');
      }
      for(let i=-32;i<33;i+=3){
        r(x+i,190,1,2,'#dfb16f');r(x+i,272,1,2,'#dfb16f');
      }
    }
    for(const x of [25,475])for(const y of [83,303])plant(x,y);
    for(const x of [224,271,338]){
      for(let k=0;k<6;k++)r(x-14+k*2,135+k,28-k*4,1,'#ffe3aa22');
      for(const side of [-1,1])r(x+side*2,139,1,3,'#edc783');
    }
    slab(108,39,284,33,9,'#36615a','#775041');
    for(const x of [114,310])for(const y of [45,60]){
      f(x,y+7,76,4,'#d18a50');
      ctx.save();ctx.translate(x,0);ctx.scale(1/stretch,1);
      for(let i=0;i<Math.floor((76*stretch-4)/7);i++){
        const u=i*7+4;
        f(u,y-3,6,11,i%3?'#a96a40':'#d4cf96');r(u+1,y+1,4,2,white);r(u+1,y-4,4,2,brass);
      }
      ctx.restore();
    }
    f(199,41,102,31,brass);f(201,43,98,27,'#244741');
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      r(206+i*31,47+j*5,14+j%2*4,1,white);r(227+i*31,47+j*5,4,1,brass);
    }
    // Leave a working aisle between the shelves and the lower service counter.
    r(108,81,284,25,'#49253a38');
    for(const x of [204,296]){
      r(x,39,1,42,ink);f(x-3,80,7,4,brass);f(x-6,83,13,4,'#34645e');
      r(x-4,87,9,1,'#fff5be');r(x-6,88,13,12,'#ffc15b18');
    }
    slab(108,106,284,12,14,'#edd1a3','#824635');
    for(let i=114;i<388;i+=6)r(i,119,2,11,'#b8754a');
    f(109,129,282,3,brass);
    // Espresso machine and grinder.
    ctx.save();ctx.translate(166,113);ctx.scale(1/stretch,1);
    slab(-20,-17,40,15,3,'#8d9ba2','#495260');f(-17,-13,34,12,'#25323b');
    for(const x of [-11,10])f(x-3,-12,7,4,'#c6c5b8');
    f(-21,-20,42,7,'#bb4a38');r(-18,-18,30,1,'#ef926b');
    f(-33,-12,10,14,'#434853');f(-34,-19,12,9,'#724238');
    ctx.restore();

    f(314,96,66,19,'#7c4e3a');
    ctx.save();ctx.translate(314,0);ctx.scale(1/stretch,1);
    for(const y of [99,107])for(let i=0;i<Math.floor(66*stretch/8);i++){
      const x=3+i*8;
      r(x,y+3,5,2,'#c6743c');r(x+1,y,3,3,i%2?'#ffa796':white);r(x+2,y-1,1,1,'#c34a48');
    }
    ctx.restore();
    r(314,96,66,19,'#c3eef12b');r(315,96,64,1,white);
    for(let i=0;i<16;i++)r(358-i,98+i,3,1,'#ffffff52');
    for(const x of [224,271]){r(x-5/stretch,113,10/stretch,4,'#644034');}
    for(const x of [204,296]){
      for(let i=0;i<10;i++)r(x-7-i,89+i*3,14+i*2,3,'#ffca6a16');
    }
    f(335,115,22,3,'#b98d59');
    for(let j=0;j<4;j++)r(340,109+j*1.5,12,1,white);
    for(const x of [109,387]){
      r(x,92,1,15,'#433448');r(x-3,90,8,4,'#f3ab63');
      for(let j=0;j<5;j++)r(x-j*2,94+j*3,1,3,'#43804c');
    }
    for(const x of [24,411]){
      f(x,159,65,86,'#2c6058');f(x+4,163,57,78,'#417669',brass);
      for(const y of [166,225]){slab(x+6,y,53,12,3,'#ac4939','#702d37');r(x+9,y+2,46,2,'#e68e57');}
      slab(x+11,192,43,18,6,'#da975b','#754038');
    }
    for(const x of [140,312]){
      slab(x,204,48,26,9,'#c97b47','#764440');
      ctx.save();ctx.translate(x+9,216);ctx.scale(.36/stretch,.36);plant(0,0);ctx.restore();
      ctx.save();ctx.translate(x+24,249);ctx.scale(1/stretch,1);
      slab(-7,0,14,9,5,'#275c56','#684538');ctx.restore();
    }
  }else if(key==='nap'){
    r(0,38,500,282,'#33415b');
    for(let y=38;y<320;y+=8)for(let x=0;x<500;x+=10)r(x+(y%3),y,3,1,'#637396');
    for(const x of [16,484])for(const y of [61,301])plant(x,y);
    for(const y of rows)for(const x of xs){
      f(x-46,y-34,92,94,'#4a536e','#bea580');f(x-43,y-31,86,88,'#545b7d','#303e59');
      slab(x-38,y-26,76,30,27,'#a7acc5','#6c789e');
      f(x-34,y-12,68,39,'#232740');r(x-31,y-9,62,3,'#ffc783');
      f(x-28,y+4,56,21,'#dacebd');f(x-25,y+1,18,11,white);f(x-5,y+2,32,21,['#6085a9','#507d79','#936a80','#786a99'][(xs.indexOf(x)+rows.indexOf(y))%4]);
      r(x-4,y+3,30,3,'#99bfce');r(x+4,y+7,2,15,'#38628d');
      f(x-37,y+5,6,10,'#26334f');r(x-36,y+8,4,3,'#90ddd1');
      slab(x-17,y+36,34,10,5,'#bfb2ce','#766787');
      r(x-32,y-23,18,3,'#334159');
      for(let i=0;i<3;i++)r(x-31+i*5,y-22,3,1,i===0?'#7dfde2':'#7e96be');
      r(x+23,y-25,8,5,'#5a4153');r(x+24,y-21,6,2,'#ffda96');
      for(let i=0;i<9;i++)r(x+24-i,y-19+i,6+i*2,1,'#ffda9626');
      for(let i=0;i<4;i++)r(x+12+i*3,y+8,1,13,'#efffff44');
    }
  }else if(key==='servers'){
    r(0,38,500,282,'#3c5064');
    for(let x=0;x<500;x+=25)for(let y=38;y<320;y+=20){
      r(x,y,24,19,'#5c7084');r(x+2,y+1,20,1,'#8e9fa9');r(x+2,y+14,3,2,shade);
    }
    for(const x of [179,312]){
      f(x,40,9,282,'#293840');
      for(let y=45;y<319;y+=9)r(x+2,y,5,4,'#d7aa51');
    }
    for(const x of bays)for(const y of rows){
      for(let i=0;i<3;i++){
        const wire=['#4cabc4','#e29c4e','#599988'][i];
        r(x-20+i*5,y-42,2,10,wire);r(x-20+i*5,y-42+i*2,30,2,wire);
        r(x+10+i*5,y-42+i*2,2,10,wire);
      }
      slab(x-31,y-34,62,13,49,'#617c89','#243547');
      for(let i=0;i<2;i++){
        const a=x-28+i*29;f(a,y-25,27,50,'#0c1826');
        for(let j=0;j<7;j++){
          const b=y-23+j*7;f(a+1,b,25,6,'#435164');
          r(a+3,b+2,10,2,'#101f2f');r(a+16,b+2,5,2,'#95b0be');
        }
        r(a+2,y-31,20,3,'#304551');
      }
    }
    slab(207,44,86,52,14,'#34475f','#1a2031');f(211,48,78,43,'#081929');
    for(let i=0;i<9;i++)r(218+i*7,78-(i*11%18),4,5+i*11%18,'#466074');
    slab(208,204,84,19,12,'#b6c7ce','#596375');
    for(const x of [212,252]){f(x,188,36,23,'#102337');r(x+2,190,32,2,'#8dceca');f(x+3,215,28,6,'#4f5e70');}
  }else{
    r(0,38,500,282,'#495260');
    for(let i=0;i<700;i++)r((i*169)%500,38+(i*211)%282,2,1,'#f1e7bd24');
    for(const x of [0,475]){r(x,38,25,282,'#688654');for(let y=85;y<320;y+=46)plant(x+12,y);}
    // Dedicated access road behind the parked cars, out of the pedestrian route.
    r(0,32,500,24,'#343e51');r(0,55,500,5,'#e4d7af');
    for(let i=0;i<500;i+=19)r(i,48,9,1,'#e4d7af');
    for(const x of [110,365]){
      f(x,189,22,27,'#2d795e');
      for(let i=0;i<6;i++)r(x+10-i,194+i,1+2*i,1,white);
      r(x+8,200,5,11,white);
    }
    for(const x of [48,402])for(const y of [226,313])r(x,y,50,2,white);
    for(let i=0;i<20;i++)r(i*25,182,13,2,white);
    for(let i=0;i<9;i++)r(212+i*9,163,5,40,white);
    for(const x of xs)for(const sign of [-1,1])r(x+sign*48,61,2,81,white);
    function car(x:number,y:number,tone:string){
      r(x-21,y-31,47,74,shade);f(x-20,y-37,40,74,tone);r(x-17,y-35,34,2,'#ffffff7a');
      for(const dx of [-16,10]){r(x+dx,y-34,6,4,white);r(x+dx,y+31,6,4,'#d53c4a');}
      f(x-17,y-21,34,47,'#244459');r(x-15,y-19,30,3,'#629ba6');f(x-15,y-10,30,25,tone);
      r(x-12,y-8,24,2,'#ffffff50');r(x-12,y+19,24,2,'#558395');
      for(const dx of [-24,19])f(x+dx,y-9,6,5,tone);
    }
    xs.forEach((x,i)=>car(x,101,['#de7042','#adbec9','#3da38b','#7d90c8'][i]));
    car(73,268,'#c8ad71');car(426,268,'#a84445');
    for(const x of [170,302]){slab(x,231,28,16,24,'#f0ab48','#95472e');f(x+4,246,20,13,ink);r(x+7,248,13,4,'#94dad6');}
  }
  ctx.restore();
}

export function animateAmenities(g:Phaser.GameObjects.Graphics,key:string,t:number,occupied:Set<number>,online?:boolean,elapsed?:ReadonlyMap<number,number>) {
  const r=(x:number,y:number,w:number,h:number,color:number,alpha=1)=>g.fillStyle(color,alpha).fillRect(Math.round(x)*2,Math.round(y)*2,w*2,h*2);
  if(key==='cafe'){
    const busy=occupied.has(0)||occupied.has(1);
    const stretch=g.scaleX||1;
    const queue=[0,1,2].filter(i=>occupied.has(i));
    const age=(i:number)=>elapsed?.get(i)??0;
    const serving=queue.filter(i=>age(i)<4700).sort((a,b)=>age(b)-age(a))[0]??-1;
    const target=[224,271,338][serving]??250;
    const reach=serving<0?0:Math.min(1,age(serving)/1150);
    const ageMs=age(serving);
    const center=serving<0?250:serving===2?250+88*Math.sin(Math.PI*Math.min(1,ageMs/1400)):
      ageMs<800?250-84*ageMs/800:ageMs>3200?target+(250-target)*Math.min(1,(ageMs-3200)/1500):
      166+(target-166)*Math.max(0,Math.min(1,(ageMs-1200)/1450));
    // World pixels match the agents' 32 × 48 sprites. Only floor positions stretch.
    const pixel=(x:number,y:number,w:number,h:number,color:number)=>
      g.fillStyle(color).fillRect(Math.round(center*2)+x/stretch,212+y,w/stretch,h);
    const ink=0x242136,skin=0xd99265;
    const bob=Math.round(Math.sin(t/440));
    pixel(-8,-11,16,12,ink);pixel(-7,-10,14,10,0xffe9c4);
    pixel(-5,-9,10,10,0x2d705f);pixel(-3,-4,6,1,0x87b89d);
    pixel(-7,-22+bob,14,13,ink);pixel(-6,-19+bob,12,9,skin);
    pixel(-8,-24+bob,16,6,ink);pixel(-6,-23+bob,12,4,0x377366);
    pixel(-8,-19+bob,17,2,0x225449);pixel(-1,-23+bob,3,3,0xffd277);
    pixel(-1,-12+bob,3,1,0x994741);
    for(const side of [-1,1]){
      pixel(side*3-1,-16+bob,2,t%3700<140?1:3,ink);
      const arm=side*(target-250)>0?Math.round(reach*8):0;
      pixel(side*7-2,-8,4,7+arm,0xffedcd);pixel(side*7-2,-2+arm,4,4,skin);
    }
    // Contactless reader on the countertop at each order point.
    for (let lane=0; lane<2; lane++) {
      const x = lane===0 ? 234 : 281;
      const ms=age(lane);
      const pending=occupied.has(lane)&&ms>950&&ms<2250;
      r(x,109,7/stretch,8,0x243749);
      r(x+1/stretch,110,5/stretch,3,pending?0xffc963:0x79b9c6);
      if (occupied.has(lane)&&ms>=2250&&ms<3350) {
        r(x+1/stretch,110,5/stretch,3,0x87ffb7);
        r(x+1/stretch,115,5/stretch,Math.ceil((ms-2250)/240),0xffeac8);
      }
    }
    // Reflections glide across the pastry case, without drawing over guests.
    const glint=(t/90)%190;
    if(glint<48)for(let i=0;i<14;i++)r(316+glint+i,112-i,3,1,0xd6f8ff,.24);
    if(busy){
      for(const x of [-11,10])r(166+x/stretch,105,1/stretch,4,0x8f5d34);
      r(166+14/stretch,95,2/stretch,2,0xffd974);
    }
    for(const i of occupied){
      if(i>6||i>=3&&sip(age(i))||i===2&&age(i)>950)continue;
      const point=cupPosition(i);
      const progress=i<2?Math.min(1,Math.max(0,(age(i)-1200)/1450)):1;
      const x=166+(point.x-166)*progress,y=111+(point.y-111)*progress;
      const dot=(dx:number,dy:number,w:number,h:number,color:number)=>
        g.fillStyle(color).fillRect(Math.round(x*2)+dx/stretch,Math.round(y*2)+dy,w/stretch,h);
      dot(-5,0,11,2,0xe6d8bd);dot(-3,-6,7,6,0xfff8e8);dot(4,-5,2,3,0xfff8e8);
      dot(-2,-6,5,2,0x73391f);
      if(i<2&&age(i)<1100)dot(-1,-13,2,7,0x8f5232);
      if(i!==2)for(let j=0;j<3;j++){
        const rise=(t/165+j*4)%12;
        r(x+Math.sin(rise/3)/stretch,y-4-rise,1/stretch,2,0xfff9ed,.68-rise*.045);
      }
    }
  }else if(key==='nap'){
    for(const i of occupied){
      const x=xs[i%4],y=rows[Math.floor(i/4)];
      r(x-31,y-9,62,33,0x212141,.64);r(x-36,y+8,4,3,0xe6a478);
      for(let k=0;k<2;k++){
        const dy=(t/165+k*15)%30;
        const u=x+16+Math.sin(dy*.23)*3,v=y+6-dy;
        r(u,v,6,1,0xf0eaff);r(u,v+5,6,1,0xf0eaff);
        for(let j=1;j<5;j++)r(u+5-j,v+j,1,1,0xf0eaff);
      }
    }
  }else if(key==='servers'){
    const led=online===undefined?0x8f9dad:online?0x5ff3c9:0xff7f6f;
    const pulse=.65+.3*Math.cos(t/480);
    r(216,52,68,4,led,pulse);
    rows.forEach((y,row)=>bays.forEach((x,col)=>{
      const used=occupied.has(2+4*row+col);
      if(used)r(x-29,y-28,58,54,0x6ee3ff,.13);
      for(const dx of [-6,23])for(let j=0;j<7;j++)r(x+dx,y-21+j*7,2,2,led,used||online&&((Math.floor(t/200)+j+col)%4===1)?1:.46);
    }));
    for(let i=0;i<2;i++)if(occupied.has(i)){
      for(let j=0;j<5;j++)r(216+i*40,194+j*3,7+((Math.floor(t/230)+j*7)%19),1,0x9eeaca);
    }
  }else{
    const phase=t%15000;
    const car=phase<5500?-48+phase/5500*236:188+Math.max(0,phase-8100)*340/6900;
    const raised=Math.max(0,Math.min(1,(phase-5900)/1200,(10600-phase)/1300));
    r(car,38,42,17,0x1e2a37);r(car+1,39,40,15,0x539bbb);
    r(car+6,39,27,14,0x22384f);r(car+11,39,16,14,0x77bfd2);
    r(car+12,40,13,2,0xacf3e8);r(car+39,41,3,3,0xfff6c5);
    for(const step of [6,29]){r(car+step,37,6,2,0x18222d);r(car+step,54,6,2,0x18222d);}
    for(let i=0;i<21;i++){
      const angle=raised*1.55;
      r(244-i*Math.sin(angle),33+i*Math.cos(angle),3,2,i%8<4?0xf57044:0xffefc8);
    }
    r(241,30,9,8,0x232b3c);r(243,32,5,4,raised>.95?0x5aeabc:0xf96a59);
    for(const x of [110,365])for(const dy of [0,7,14])r(x+2,188+dy,18,2,0xc0fff6,.15+.12*Math.cos(t/200+dy));
    for(const i of occupied){
      if(i<6){
        const x=[...xs,73,426][i],y=i<4?101:268;
        for(const dx of [-16,10])r(x+dx,y+31,6,4,0xffb459,.6+.4*Math.cos(t/160));
        if(i===0||i===2){
          r(x-10,y-4,20,10,0x1b3c45);r(x-8,y-2,2+Math.floor(t/170)%15,6,0x7de0ac);
        }
      }else r(i===6?177:309,248,13,4,0x64ffc1);
    }
  }
}
