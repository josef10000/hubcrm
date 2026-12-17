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
  function mug(x:number,y:number){
    r(x-5,y,12,3,shade);f(x+2,y-5,5,5,white);f(x-4,y-7,9,9,white);
    r(x-3,y-6,7,3,'#854535');r(x-2,y-5,3,1,brass);
  }
  if(key==='cafe'){
    r(0,38,500,282,'#754937');
    for(let y=38;y<320;y+=9)for(let x=y%2?-31:0;x<500;x+=62){
      r(x,y,61,8,(x+y)%3?'#bb8056':'#cd925f');r(x,y,61,1,'#ffe6af66');r(x+7,y+3,16,1,'#7040393d');
    }
    for(const x of [25,475])for(const y of [83,303])plant(x,y);
    slab(108,39,284,33,9,'#36615a','#775041');
    for(const x of [114,310])for(const y of [45,60]){
      f(x,y+7,76,4,'#d18a50');
      for(let i=0;i<10;i++){
        const u=x+i*7+4;
        f(u,y-3,6,11,i%3?'#a96a40':'#d4cf96');r(u+1,y+1,4,2,white);r(u+1,y-4,4,2,brass);
      }
    }
    f(199,41,102,31,brass);f(201,43,98,27,'#244741');
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      r(206+i*31,47+j*5,14+j%2*4,1,white);r(227+i*31,47+j*5,4,1,brass);
    }
    // Apron, rolled sleeves, hair and cap.
    f(238,87,24,21,'#f0e4ce');f(242,89,16,18,'#317064');
    f(241,73,18,17,'#bb7959');r(244,81,2,3,ink);r(254,81,2,3,ink);
    f(239,69,22,10,'#333b45');r(238,76,26,3,'#457864');r(249,71,3,4,brass);
    slab(108,101,284,17,14,'#edd1a3','#824635');
    for(let i=114;i<388;i+=6)r(i,119,2,11,'#b8754a');
    f(109,129,282,3,brass);
    // Espresso machine and grinder.
    slab(142,81,48,25,7,'#8d9ba2','#495260');f(145,89,42,17,'#25323b');
    for(const x of [155,176]){f(x-4,92,9,6,'#c6c5b8');mug(x,106);}
    f(141,80,50,9,'#bb4a38');r(144,82,39,2,'#ef926b');f(121,90,15,22,'#434853');f(120,79,17,13,'#724238');
    f(314,85,66,29,'#7c4e3a');
    for(const y of [90,103])for(let i=0;i<5;i++){
      const x=318+i*12;f(x,y+4,10,5,'#c6743c');r(x+2,y,6,6,i%2?'#ffa796':white);r(x+4,y-1,2,2,'#c34a48');
    }
    r(314,85,66,29,'#c3eef12b');r(315,85,64,2,white);
    for(let i=0;i<20;i++)r(358-i,88+i,4,1,'#ffffff52');
    for(const x of [224,271]){r(x-10,104,20,8,'#644034');mug(x,108);}
    for(const x of [24,411]){
      f(x,159,65,86,'#2c6058');f(x+4,163,57,78,'#417669',brass);
      for(const y of [166,225]){slab(x+6,y,53,12,3,'#ac4939','#702d37');r(x+9,y+2,46,2,'#e68e57');}
      slab(x+11,192,43,18,6,'#da975b','#754038');mug(x+22,199);mug(x+43,206);
    }
    for(const x of [140,312]){
      slab(x,204,48,26,9,'#c97b47','#764440');mug(x+23,222);plant(x+9,216);
      slab(x+15,249,18,9,5,'#275c56','#684538');
    }
  }else if(key==='nap'){
    r(0,38,500,282,'#33415b');
    for(let y=38;y<320;y+=8)for(let x=0;x<500;x+=10)r(x+(y%3),y,3,1,'#637396');
    for(const x of [25,475])for(const y of [83,303])plant(x,y);
    for(const y of rows)for(const x of xs){
      f(x-46,y-34,92,94,'#4a536e','#bea580');f(x-43,y-31,86,88,'#545b7d','#303e59');
      slab(x-38,y-26,76,30,27,'#a7acc5','#6c789e');
      f(x-34,y-12,68,39,'#232740');r(x-31,y-9,62,3,'#ffc783');
      f(x-28,y+4,56,21,'#dacebd');f(x-25,y+1,18,11,white);f(x-5,y+2,32,21,'#6085a9');
      r(x-4,y+3,30,3,'#99bfce');r(x+4,y+7,2,15,'#38628d');
      f(x-37,y+5,6,10,'#26334f');r(x-36,y+8,4,3,'#90ddd1');
      slab(x-17,y+36,34,10,5,'#bfb2ce','#766787');
      for(const dx of [-32,27])r(x+dx,y-23,5,7,white);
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

export function animateAmenities(g:Phaser.GameObjects.Graphics,key:string,t:number,occupied:Set<number>,online?:boolean) {
  const r=(x:number,y:number,w:number,h:number,color:number,alpha=1)=>g.fillStyle(color,alpha).fillRect(Math.round(x)*2,Math.round(y)*2,w*2,h*2);
  if(key==='cafe'){
    const busy=occupied.has(0)||occupied.has(1)||occupied.has(2);
    const shift=busy?Math.round(Math.sin(t/380)*6):0;
    for(const side of [-1,1]){
      r(248+side*10+shift,94,5,9,0xf9e7c4);
      r(248+side*10+shift,101,5,4,0xcb9068);
    }
    if(busy){
      for(const x of [155,176])r(x,98,1,4,0x8f5d34);
      r(177,83,5,2,0xffd974);
    }
    for(const i of occupied){
      const x=[224,271,338,163,335,67,433][i];
      const y=[102,102,88,215,215,199,199][i];
      if(i===2){r(x-16,y,32,22,0xffdd8e,.28);continue;}
      for(let j=0;j<5;j++){
        const rise=(t/115+j*4)%20;
        r(x+Math.sin(rise/3)*2,y-rise,2,3,0xfff9ed,.78-rise*.035);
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
