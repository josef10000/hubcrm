import type {FloorKit} from '../floorKit';
import type {UrbanKey} from '../urban45';

const dark='#202939',sand='#f6d993',milk='#fff0c5',wood='#995643',leaf='#247465',shadow='#19223e59';
const colors=['#d54c42','#288984','#a65387'];
export function trucksOpen(now:number){
  const hour=new Date(now).getHours();
  return hour>=6&&hour<23;
}

// Coordinates in the illustrated world are half-size, with a common pedestrian scale.
export function paintUrban(c:CanvasRenderingContext2D,key:UrbanKey){
  c.save();
  c.scale(2,2);
  c.imageSmoothingEnabled=false;
  const r=(x:number,y:number,w:number,h:number,k:string)=>{
    c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  const box=(x:number,y:number,w:number,h:number,k:string)=>{
    r(x,y,w,h,dark);r(x+1,y+1,w-2,h-2,k);r(x+2,y+1,w-4,1,'#ffffff55');
  };
  function oval(x:number,y:number,w:number,h:number,k:string){
    for(let i=-h;i<=h;i++){
      const d=Math.round(w*Math.sqrt(1-i*i/(h*h)));
      r(x-d,y+i,d*2+1,1,k);
    }
  }
  function label(x:number,y:number,s:string,color=milk){
    c.font='bold 8px monospace';c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y);
  }
  function shrub(x:number,y:number){
    oval(x+2,y,19,5,shadow);
    for(const d of [-10,9,0]){
      const v=d===0?y-14:y-8;
      oval(x+d,v,10,9,dark);oval(x+d,v-1,9,8,leaf);oval(x+d-2,v-3,7,5,'#539552');
      for(const i of [-3,0,3])r(x+d+i,v-5+(i+4)%3,2,2,i===0?sand:'#f18f74');
    }
  }
  function bench(x:number,y:number){
    r(x-34,y-4,71,7,shadow);
    for(const dx of [-29,25])box(x+dx,y-21,5,22,'#97705a');
    for(let j=0;j<3;j++)box(x-34,y-22+j*6,68,j===2?9:6,'#d27e4b');
  }
  function table(x:number,y:number){
    oval(x,y,49,7,shadow);
    for(const dx of [-31,27])box(x+dx,y-24,6,26,wood);
    box(x-42,y-33,84,28,wood);
    for(let j=0;j<4;j++)r(x-40,y-31+j*6,80,5,j%2?'#ce8e57':'#e0a56b');
    box(x-5,y-29,10,11,dark);box(x-5,y-32,5,10,'#c63636');box(x,y-32,5,10,sand);
    for(const dx of [-22,22]){oval(x+dx,y-23,11,6,wood);oval(x+dx,y-24,10,5,milk);}
  }
  const park=key==='openCinema'||key==='track';
  r(0,0,500,320,park?'#568d66':'#908d88');
  if(park){
    for(let j=0;j<500;j+=16)r(j,0,8,320,'#84b46355');
    for(let i=0;i<480;i++)r(i*149%500,i*87%317,2,1,i%2?'#40573b59':'#d7dc8038');
    for(let i=0;i<14;i++)shrub(i*38,25+i%3*4);
    r(229,265,42,55,'#d9b986');
    for(let i=0;i<7;i++)r(230,266+i*8,40,7,'#f0d5a0');
  }else{
    for(let y=0;y<320;y+=10)for(let x=-20+(y%20);x<500;x+=20)
      r(x,y,19,9,(y+x)%30?'#b2b7b6':'#bdc2bd');
  }
  if(key==='openCinema'){
    for(const x of [97,371]){
      for(let i=0;i<22;i++){
        const y=108+i*8,dx=(i*7)%11;
        r(x+dx,y,5,2,'#8cb362');r(x+dx+2,y-1,2,2,i%3===0?'#ffe4a1':'#ff9f83');
      }
    }
    for(let i=0;i<10;i++){
      const w=38-i;
      r(250-w/2,261-14*i,w,9,'#ab8858');r(251-w/2,261-14*i,w-2,7,'#dfbf80');
    }

    for(let i=0;i<7;i++){shrub(17,47+i*25);shrub(481,47+i*25);}
    for(const x of [158,335])box(x,48,9,71,wood);
    box(144,11,212,93,dark);box(147,14,206,87,'#887e82');box(150,17,200,81,dark);
    for(let i=0;i<12;i++)r(150+i*17,12,4,2,sand);
    for(const x of [47,402]){
      box(x,65,51,71,dark);box(x+3,68,45,65,sand);
      const left=x<100;
      box(x+5,70,41,48,left?'#263764':'#984868');
      oval(x+27,90,12,12,left?'#9ad5e2':'#ffb862');
      for(let i=0;i<38;i++){
        const h=4+Math.abs(i-18)*.6+Math.sin(i*.44)*3;
        r(x+7+i,117-h,1,h,dark);
      }
      label(x+25,80,left?'ORBITA':'SOLAR');
      label(x+25,128,left?'18:00':'20:00',dark);
    }
    for(const [x,y] of [[159,168],[219,168],[280,168],[340,168],[187,222],[312,222]]){
      oval(x+2,y,23,7,shadow);box(x-20,y-6,40,17,'#81354b');box(x-18,y-5,36,10,'#c95a57');
      for(const dx of [-20,16])box(x+dx,y-9,5,21,'#aa694b');
    }
    for(const x of [17,417]){
      box(x+3,222,60,38,wood);box(x+5,219,56,23,'#455268');
      for(let j=0;j<7;j++)box(x+j*9,211,10,11,j%2?milk:'#ba3545');
      box(x+8,240,50,14,dark);label(x+33,250,x<200?'INGRESSO':'PIPOCA');
      for(let j=0;j<9;j++)r(x+10+j*5,228+j%3,4,9,sand);
    }
  }else if(key==='trucks'){
    for(let i=0;i<15;i++)shrub(i*35,27);
    for(let i=0;i<3;i++){
      const x=16+i*167,k=colors[i];
      oval(x+65,118,69,7,shadow);
      box(x+93,61,33,46,k);box(x+118,83,17,24,k);box(x+99,65,22,18,dark);
      r(x+101,67,16,14,'#76b7cb');r(x+104,69,3,10,'#c9edf0');
      box(x,43,97,67,k);box(x+8,55,81,32,dark);
      r(x+1,97,94,4,milk);r(x+100,95,32,4,milk);r(x+128,87,6,4,sand);
      for(const dx of [21,107]){
        oval(x+dx,109,11,11,dark);oval(x+dx,109,6,6,'#b6d0cd');oval(x+dx,109,3,3,'#565667');
      }
      for(let j=0;j<10;j++)box(x-2+j*10,53,11,11,j%2?milk:k);
      box(x+12,33,72,18,dark);label(x+48,45,['BURGER','CAFÉ','GELATO'][i],milk);
      box(x+5,82,88,7,wood);
      for(let j=0;j<6;j++){
        const u=x+14+8*j;
        r(u,75-j%3,6,7+j%3,[sand,milk,'#e86e38'][j%3]);r(u,77,6,2,k);
      }
      box(x+65,66,21,15,leaf);r(x+67,69,12,2,milk);r(x+67,74,15,1,milk);
    }
    for(let i=0;i<500;i++){
      const y=9+Math.abs(Math.sin(i*Math.PI/167))*18;
      r(i,y,1,2,dark);if(i%13===0)box(i-2,y,6,8,sand);
    }
    for(const x of [68,235,402]){
      for(let i=0;i<4;i++){
        r(x-24,127+i*10,2,6,'#ffe594');r(x+24,127+i*10,2,6,'#ffe594');
      }
      for(let i=0;i<5;i++)r(x-13+i*6,168,5,2,'#ffe594');
    }
    table(96,231);table(250,220);table(404,231);
    for(const x of [97,403])bench(x,250);
  }else if(key==='track'){
    function stadium(radius:number,k:string){
      oval(150,180,radius,radius,k);oval(350,180,radius,radius,k);
      r(150,180-radius,200,2*radius+1,k);
    }
    stadium(108,dark);
    for(let j=0;j<4;j++){
      stadium(105-12*j,milk);stadium(104-12*j,j%2?'#c56c4f':'#ac573e');
      label(319,247+12*j,String(j+1));r(327,238+12*j,2,12,milk);
    }
    for(const x of [118,368]){
      for(const j of [-1,1]){
        const y=180+j*73;
        for(let k=0;k<4;k++){
          r(x+k*2,y+k*j,3,2,milk);r(x+k*2,y-k*j,3,2,milk);
        }
      }
    }
    stadium(57,milk);stadium(56,'#629f6d');
    for(let i=0;i<12;i++)r(141+i*18,128,9,105,'#7aca7950');
    for(const x of [66,428]){
      box(x,15,6,61,dark);box(x-23,10,53,19,'#45596a');
      for(let i=0;i<8;i++)r(x-19+i%4*12,13+Math.floor(i/4)*7,9,5,milk);
    }
    box(157,142,46,26,wood);r(158,157,44,5,sand);
    for(let i=0;i<6;i++){r(161+7*i,139,4,13,'#9adbf1');r(161+7*i,136,4,3,'#4477b1');}
    box(298,141,45,24,'#597db2');box(305,144,31,17,leaf);
    for(let i=0;i<5;i++)r(309+i*6,145,1,14,milk);
  }else{
    r(0,0,500,150,'#354555');
    for(let i=0;i<26;i++)shrub(i*21,35);
    for(let i=0;i<500;i+=10)r(i,65,5,72,'#614c43');
    for(const y of [74,119]){r(0,y,500,6,dark);r(0,y,500,3,'#a9b6b9');}
    for(let i=0;i<500;i+=10)r(i,145,8,5,sand);
    r(0,151,500,2,'#e5af57');
    for(let x=0;x<500;x+=18)r(x,159,15,1,milk);
    for(const x of [142,316]){
      box(x,194,41,47,'#45869c');box(x+5,201,31,19,dark);box(x+6,223,18,5,dark);
      r(x+29,223,7,3,sand);r(x+4,231,33,2,milk);
    }
    for(const x of [83,194,304,414]){
      for(let i=0;i<3;i++){
        r(x-8-i*3,169+i*4,4,2,'#fbe7a4');r(x+8+i*3,169+i*4,4,2,'#fbe7a4');
      }
      for(let i=0;i<4;i++)r(x-i*2,166+i*2,2+i*4,2,'#fff5d8');
      r(x-2,173,5,6,'#fff5d8');
    }
    for(let i=0;i<16;i++){
      r(190+i*8,209,6,4,'#e3c271');
      r(190+i*8,215,6,2,'#efce7c');
    }
    for(let i=0;i<16;i++){
      r(243,192+i*8,4,6,'#eac473');r(251,192+i*8,4,6,'#eac473');
    }
    bench(72,240);bench(427,240);
    box(182,9,136,31,dark);label(250,23,'M   ESTAÇÃO HUB');label(250,34,'LINHA JARDIM',sand);
  }
  for(const x of [26,475]){
    shrub(x,296);box(x-2,249,5,42,dark);
    box(x-6,238,13,16,sand);r(x-3,240,7,11,milk);box(x-8,235,17,5,'#465568');
  }
  c.restore();
}

export function animateUrban(g:Parameters<FloorKit['animate']>[0],key:UrbanKey,t:number,occupied:Set<number>,elapsed:ReadonlyMap<number,number>|undefined,sky:Parameters<FloorKit['animate']>[5]){
  const r=(x:number,y:number,w:number,h:number,color:number,a=1)=>g.fillStyle(color,a).fillRect(Math.round(x)*2,Math.round(y)*2,w*2,h*2);
  const disk=(x:number,y:number,w:number,color:number,a=1)=>g.fillStyle(color,a).fillCircle(x*2,y*2,w*2);
  const night=1-(sky?.daylight??1);
  const age=(i:number)=>elapsed?.get(i)??t;
  const hour=new Date().getHours();
  for(const x of [26,475]){
    disk(x,246,12,0xffcf74,.22*night);
    disk(x,272,32,0xffcf74,.17*night);
  }
  if(key==='metro'){
    const phase=t%19500;
    const ease=Math.min(1,phase/6000);
    const x=-530*(1-ease)**2+520*Math.max(0,(phase-13000)/6500)**2;
    const door=Math.min(1,Math.max(0,Math.min((phase-6200)/700,(12600-phase)/700)));
    for(let i=0;i<4;i++){
      const u=x+110*i+29;
      r(u,58,110,73,0x1e2b40);r(u+2,60,106,64,0xd4e1dc);r(u+7,55,96,5,0x87a5aa);
      r(u+2,65,106,4,0x2b7989);r(u+2,102,106,12,0x2b7989);r(u+2,112,106,3,0xecd173);
      for(const dx of [7,25,71,89]){
        r(u+dx,73,15,24,0x1d3345);r(u+dx+1,74,13,21,0x78a9b7);
        r(u+dx+3,75,3,19,0xccebee,.55);
      }
      r(u+42,69,28,55,0x273647);
      for(const d of [-1,1]){
        const px=u+56+d*door*12+(d<0?-13:1);
        r(px,70,12,53,0x98a6b1);r(px+1,73,10,24,0x344752);
      }
      r(u+15,125,15,9,0x192533);r(u+80,125,15,9,0x192533);
      if(occupied.has(i)){
        r(u+51,64,11,2,door===1?0x65ffb3:0xffb347);
        if(door>.8)r(u+44,129,24,19,0xffc477,.46);
      }
    }
    for(const i of [4,5])if(occupied.has(i)){
      const u=i===4?151:325;
      r(u,205,23,11,0x72fcdc);r(u+1,227,11,(age(i)/230)%11,0xffefcb);
    }
  }else if(key==='openCinema'){
    const active=Array.from(occupied).some(i=>i<6);
    const space=hour<20;
    r(152,19,196,77,space?0x202b56:0xb95159);
    if(space){
      for(let i=0;i<42;i++)r(154+(i*43+t/270)%190,22+i*13%66,1,1,0xffedc3);
      disk(254,57,29,0x4274a4);disk(247,51,21,0x57b5bd);disk(238,47,9,0x9ed59b);
      const x=254+67*Math.sin(t/2100),y=51+26*Math.cos(t/2100);
      r(x-13,y-2,26,5,0x7b97df);r(x-4,y-4,8,9,0xffdb82);
    }else{
      disk(259,57,23,0xffcd74);
      r(152,64,196,32,0x53385c);
      for(let i=0;i<8;i++)r(233+Math.sin(t/700+i)*14,64+i*4,40-i*3,2,0xffb273,.75);
      for(let i=0;i<3;i++)r(155+(i*56+t/155)%165,30+i*7,19,2,0xffd6b2);
    }
    if(active){
      const a=.07+.05*Math.sin(t/310);
      g.fillStyle(0xffdfa0,a).fillTriangle(300,189,700,189,500,456);
    }
    for(const i of [6,7])if(occupied.has(i)){
      const x=i===6?71:450;
      r(x-6,i===6?125:251,14,7,0xffe39c);
      for(let j=0;j<4;j++)disk(x-5+3*j,(i===6?119:246)-Math.abs(Math.sin(age(i)/270+j))*9,1.8,0xffe5ad);
    }
  }else if(key==='trucks'){
    const open=trucksOpen(Date.now());
    for(let i=0;i<3;i++){
      const x=25+i*167;
      if(!open){
        r(x,64,79,19,0x576374);
        for(let j=0;j<6;j++)r(x,65+j*3,79,1,0x303a49);
      }
      if(!open||!occupied.has(i))continue;
      const stage=age(i)%5500;
      const u=x+44;
      r(u-7,80+Math.min(5,stage/440),14,6,[0xe08b44,0xecd7ba,0xf3abc8][i]);
      for(let j=0;j<4;j++)disk(u+Math.sin(t/470+j)*4,79-(age(i)/130+4*j)%18,2,0xffedcf,.55);
    }
    for(let i=3;i<6;i++)if(occupied.has(i)){
      const x=[74,381,228][i-3],y=i===5?195:206;
      r(x-5,y,10,5,[0xd8a25f,0xe1accf,0x803e2d][i-3]);r(x-5,y-1,10,1,0xffcf83);
    }
    for(let i=0;i<500;i+=13)disk(i+1,12+Math.abs(Math.sin(i*Math.PI/167))*18,6,0xffba38,.28*night);
  }else{
    for(let i=0;i<4;i++)if(occupied.has(i)){
      const x=225+i*10;
      r(x,173,6,15,0x3a6d63);r(x,187-(age(i)/720)%14,6,2,0xffdb8f);
    }
    if(occupied.has(4))for(let j=0;j<4;j++)disk(179+j,167+(age(4)/160+j*3)%9,1,0x8ce2fd);
    if(occupied.has(5))r(302,146,34*(.5+.5*Math.sin(t/450)),5,0xbfffbc);
    for(const x of [67,429])disk(x,22,48,0xffdc86,.26*night);
  }
}
