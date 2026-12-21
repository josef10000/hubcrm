import type Phaser from 'phaser';
import {cutaways,fixed,type Box,type CampusKey} from '../campus';

// The scenery is baked with the hall. Two world pixels form one art pixel.
export function drawCampus(ctx:CanvasRenderingContext2D,key:CampusKey) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0,key==='garage'?0:key==='pool'?64:76,1000,640);
  ctx.clip();
  const ink='#223043', brass='#e7b773',cream='#fff2c9', teal='#316965',shadow='#15263942';
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x/2)*2,Math.round(y/2)*2,w,h);
  };
  let seed=612;
  const rnd=(n:number)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return (seed%Math.max(n,1));};
  const frame=(x:number,y:number,w:number,h:number,col:string,line=ink)=>{
    r(x,y,w,h,line);r(x+2,y+2,w-4,h-4,col);
  };
  function slab(x:number,y:number,w:number,h:number,col:string,edge:string,depth=12){
    r(x+6,y+depth,w,h+4,shadow);
    frame(x,y+depth,w,h,edge);
    frame(x,y,w,h,col);
    r(x+2,y+2,w-4,2,'#ffffff70');
    r(x+w-6,y+6,4,h-8,'#00083224');
    r(x+2,y+h,4,depth-2,'#ffffff26');
  }
  function label(x:number,y:number,t:string,col=cream,size=14) {
    ctx.fillStyle=col;ctx.font='bold '+size+'px monospace';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x,y);
  }
  function sprinkle(x:number,y:number,w:number,h:number,count:number,col:string) {
    for(let i=0;i<count;i++)r(x+rnd(w-6),y+rnd(h-4),rnd(4)*2+2,2,col);
  }
  function plants(x:number,y:number,w:number,h:number){
    frame(x,y,w,h,'#264c43','#1c3b3b');
    for(let i=0;i<w*h/135;i++){
      const left=x+2+rnd(w-22),top=y+4+rnd(h-20);
      r(left+2,top+2,14,12,'#183d3e');
      r(left,top+4,18,6,'#275b4b');
      r(left+2,top,14,8,['#397f57','#5c9d66','#477960','#589455'][rnd(4)]);
      r(left+4,top,8,2,'#a9ca6b');
      r(left+2,top+2,4,2,'#7abd65');
      if(!rnd(6)){r(left+8,top+4,6,4,'#fe9b78');r(left+10,top+2,2,6,'#ffe6ad');}
    }
  }
  function planter([x,y,w,h]:Box){
    slab(x,y,w,h-12,'#c08a56','#805649',12);
    plants(x+6,y+4,w-12,h-20);
    for(let i=6;i<w-2;i+=12)r(x+i,y+h-12,2,10,'#593c36');
  }
  function stone(x:number,y:number,w:number,h:number,dark=false){
    const col=dark?'#697882':'#cfc2ab';
    r(x,y,w,h,dark?'#445361':'#a18e81');
    for(let j=y;j<y+h;j+=32)for(let i=x;i<x+w;i+=48){
      const tw=Math.min(48,x+w-i),th=Math.min(32,y+h-j);
      r(i,j,tw-1,th-1,col);
      r(i,j,tw-1,2,'#ffffff20');
      r(i,j,tw-1,th-1,['#65556d0e','#fff0cb0b','#fef5cd15'][rnd(3)]);
      sprinkle(i,j,tw,th,4,dark?'#17253918':'#8c7a6d23');
    }
  }
  function rail(x:number,y:number,w:number) {
    r(x+4,y+4,w,6,shadow);
    frame(x,y-28,w,32,'#bde5ea72','#37555e');
    r(x+2,y-26,w-4,4,cream);
    for(let a=0;a<w-2;a+=42){
      r(x+a,y-28,4,32,ink);r(x+a,y-28,2,30,brass);
      if(a+36<w)for(let i=0;i<6;i++)r(x+a+14+i*2,y-10-i*2,8,2,'#ffffff65');
    }
  }
  function rug(x:number,y:number,w:number,h:number,col:string) {
    frame(x,y,w,h,col);frame(x+6,y+6,w-12,h-12,col,brass);
    for(let i=0;i<4;i++){
      const px=x+(i%2?w-20:20),py=y+(i<2?20:h-20);
      for(let j=-4;j<=4;j++)r(px-(4-Math.abs(j))*2,py+j*2,(4-Math.abs(j))*4+2,2,brass);
    }
  }
  function water(x:number,y:number,w:number,h:number) {
    frame(x,y,w,h,'#e2d8b8');
    frame(x+6,y+6,w-12,h-12,'#66cfce','#437883');
    r(x+8,y+8,w-16,12,'#2e8da3');
    r(x+8,y+8,8,h-16,'#2b8f9f');
    for(let j=24;j<h-12;j+=18)r(x+14,y+j,w-24,2,'#267ca434');
    for(let i=22;i<w-14;i+=18)r(x+i,y+12,2,h-22,'#267ca434');
    sprinkle(x+18,y+24,w-34,h-40,w*h/520,'#c5f6ea82');
    r(x+12,y+h-12,w-24,4,'#c5f6ea');
    r(x+2,y+h,w-4,4,'#836f67');
  }
  function reception(){
    stone(0,76,1000,564);
    // Separate entrance and lobby carpets. Leave a continuous stone apron
    // under the turnstiles without gold lines through the card readers.
    rug(430,86,126,224,'#21545a');
    rug(392,456,214,172,'#256060');
    frame(440,132,106,102,ink,brass);
    frame(444,136,98,94,'#142535','#315467');
    label(493,254,'HUB',cream,18);
    label(493,273,'CENTRAL',brass,13);
    for(const x of [432,568]){
      for(let j=0;j<5;j++){
        r(x-j*3,376+j*3,3,3,'#589586');r(x+j*3,376+j*3,3,3,'#589586');
      }
    }
    rug(566,106,328,176,'#804e46');
    rug(48,282,184,174,teal);
    for(const x of [320,674]){
      r(x-13,389,26,7,shadow);r(x-9,395,18,2,shadow);
    }
    for(const x of [269,377]){
      frame(x-16,141,32,33,'#594353');
      r(x-12,144,24,4,'#96645b');
      r(x-22,98,44,4,'#956640');r(x-20,102,40,3,'#ffdc94');
      for(let i=0;i<18;i++)r(x-20-i,105+i*2,40+i*2,2,'#ffe78712');
    }
    // Cherry veneer returns at the end of a veined stone welcome counter.
    for(const [x,y,w,h] of fixed.reception.slice(0,2)) {
      slab(x,y,w,h-24,'#cf9566','#8b4939',24);
      for(let dx=8;dx<w-6;dx+=8)r(x+dx,y+h-24,2,20,'#5e3834');
      frame(x+6,y+6,w-12,h-36,'#edddc4','#e6b47c');
      sprinkle(x+8,y+6,w-14,h-36,24,'#97867735');
      r(x+2,y+h-6,w-4,2,brass);
    }
    for(const x of [230,338]){
      r(x+10,184,28,10,shadow);
      frame(x,160,42,26,'#487081');
      r(x+4,164,34,6,'#5f8494');r(x+12,180,16,2,cream);
      r(x+18,184,6,8,ink);r(x+10,192,22,4,ink);
      frame(x+12,198,32,10,'#7d8990');r(x+46,202,4,6,teal);
    }
    frame(226,210,140,28,ink,brass);label(311,224,'Hub Central',cream,13);
    for(const [x,y,w,h] of fixed.reception.slice(2,5)){
      slab(x,y,w,h-12,'#8d9fac','#465c76');
      frame(x+4,y+8,14,20,'#284451');
      r(x+6,y+12,10,4,'#69edb4');
      r(x+4,y+42,14,4,cream);
    }
    water(...fixed.reception[5]);planter(fixed.reception[6]);
    for(const [w,y] of [[54,356],[30,342],[16,330]])slab(788-w/2,y,w,14,'#e9c897','#9c775e');
  }
  function atrium(){
    stone(0,76,1000,564);
    rug(76,300,216,164,teal);
    rug(708,140,228,142,'#724d46');
    for(const [x,y,w,h] of fixed.atrium.slice(0,2)){
      frame(x,y,w,h,'#54453c');
      for(let i=0;i<5;i++) {
        r(x+6+i*2,y+6+i*4,w-12-i*4,4,i%2?'#755843':'#b99068');
      }
      plants(x+12,y+26,w-24,h-36);
      for(let i=28;i<w-28;i+=64){
        frame(x+i,y+12,12,h-24,'#76665c');
        r(x+i+2,y+14,4,h-28,'#ceac7b');
      }
      r(x+8,y+24,w-16,6,shadow);
      rail(x,y+4,w);rail(x,y+h,w);
    }
    // The glass deck reveals the lower garden between steel joists.
    plants(304,288,392,88);
    frame(300,288,400,88,'#79bdd2b8','#37616c');
    for(let x=300;x<700;x+=50){
      r(x,288,4,88,ink);r(x+2,288,2,88,'#c3e6e8');
      for(let y=0;y<20;y++)r(x+4+y*2,350-y*2,6,2,'#ecfaff66');
    }
    for(const y of [290,368])r(300,y,400,4,brass);
    planter(fixed.atrium[2]);planter(fixed.atrium[3]);
    for(let i=0;i<4;i++) {
      const y=504+i*8;
      r(336,y,328,8,'#b6987b');r(336,y,328,2,'#e3cf9d');r(336,y+6,328,2,'#845a46');
    }
  }
  function pool(){
    r(0,64,1000,576,'#8e5849');
    r(0,64,1000,6,'#e7c698');
    for(let y=76;y<640;y+=16){
      for(let x=((y-76)%32?-80:0);x<1000;x+=160) {
        r(x,y,158,14,['#c88856','#d39864','#c8855e','#d5915d'][rnd(4)]);
        r(x,y,158,2,'#ffeaba45');r(x+4,y+6,2,2,'#623c33');
        sprinkle(x+6,y+2,144,12,10,'#87514240');
      }
    }
    water(...fixed.pool[0]);
    for(let i=0;i<3;i++){
      const y=192+i*68;
      r(192,y,360,4,'#11657891');
      for(const x of [192,548])r(x,y-12,4,28,'#11657891');
    }
    for(const y of [226,294])for(let x=156;x<588;x+=10)r(x,y,8,6,x%80<40?'#ff8669':'#fff6d9');
    for(const x of [276,304]){
      frame(x,352,8,42,'#bfe8f2');r(x+2,354,2,34,cream);
    }
    for(const y of [356,368,380])frame(282,y,24,6,'#bcc6d6');
    for(const [x,y,w,h] of fixed.pool.slice(1)){
      const cx=x+w/2;
      frame(cx-4,y+18,8,h-22,'#dec494');
      frame(cx-17,y+h-11,34,11,'#8b674c');
      r(cx-14,y+h-9,28,3,'#f2d295');
      for(let i=0;i<20;i++){
        const dw=Math.min(i*4+10,w/2);
        r(cx-dw+6,y+22+i*2,dw*2,2,shadow);
        r(cx-dw,y+i*2,dw*2,2,'#ae5848');
        r(cx-dw+2,y+i*2,dw*2-4,2,'#ff8360');
        for(const sign of [-1,1])r(cx+sign*Math.floor(dw*.52)-6,y+i*2,12,2,cream);
      }
      for(let j=-2;j<=2;j++){
        const edge=cx+j*18;
        for(let k=-8;k<=8;k+=2){
          const h=8-Math.floor(k*k/10);
          r(edge+k,y+39,2,h+4,ink);
          r(edge+k,y+39,2,h+2,j%2?'#ffe4a1':'#c94c46');
        }
      }
      r(cx-4,y-2,8,6,brass);
    }
    rail(84,112,730);
  }
  function car([x,y,w,h]:Box,tint:string) {
    r(x+6,y+8,w,h,shadow);
    for(const side of [x,x+w-10])for(const yy of [y+24,y+h-42])frame(side,yy,10,26,ink);
    frame(x+6,y,w-12,h,tint);frame(x+2,y+10,w-4,h-18,tint);
    frame(x+8,y+24,w-16,h-60,'#214255');
    r(x+12,y+26,w-24,6,'#4f788f');
    for(let i=0;i<9;i++)r(x+20+i*2,y+48-i*2,16,2,'#b9ecfb55');
    frame(x+14,y+50,w-28,44,tint);
    r(x+16,y+52,w-32,4,'#ffefde60');
    r(x+10,y+106,w-20,4,shadow);
    r(x+8,y+8,w-16,4,'#ffefcf70');
    r(x+18,y+h-18,w-36,12,ink);
    r(x+26,y+h-14,w-52,4,cream);
    for(const xx of [x+6,x+w-20]){
      frame(xx,y+h-24,14,12,cream);frame(xx,y+6,14,8,'#ff7464');
    }
  }
  function garage(){
    stone(0,128,1000,512,true);
    r(0,0,1000,134,'#182b40');
    for(let x=0;x<1000;x+=76){
      r(x,0,74,122,'#39445a');r(x,58,74,18,'#d29757');
      r(x+4,4,4,116,'#606579');r(x+10,6,2,114,ink);
    }
    for(const y of [12,30]){frame(0,y,1000,16,'#87474b');r(0,y+2,1000,2,'#ff987a');}
    for(let x=146;x<976;x+=228){
      frame(x,76,104,12,'#e5fbff');r(x-10,90,124,28,'#c5ffff14');
    }
    for(let x=116;x<948;x+=114)r(x,136,4,174,cream);
    for(let x=166;x<=400;x+=114)r(x,438,4,194,cream);
    for(let x=40;x<980;x+=68)r(x,368,42,4,'#ffca65');
    for(const [x,y] of [[240,402],[638,322]]){
      r(x,y,60,8,cream);
      for(let i=0;i<10;i++)r(x+58+i*2,y-16+i*2,4,40-i*4,cream);
    }
    label(400,232,'P',cream,52);label(628,232,'EV','#97fbd4',42);
    fixed.garage.slice(0,7).forEach((b,i)=>car(b,['#9cb6c4','#cb6252','#d8ae58','#7bb8a7','#dddccd','#507eb1','#b46e53'][i]));
    slab(926,214,46,68,'#b9c6c9','#596776');
    frame(932,220,34,30,teal);label(948,234,'EV');
    for(let i=0;i<9;i++)r(930+i*4,262,2,12,ink);
    slab(774,448,170,30,'#ce9e55','#745039');
    for(let i=0;i<8;i++)for(let j=0;j<10;j++)r(778+i*20+j,452+j*2,8,2,ink);
  }
  ({pool,atrium,garage,reception})[key]();
  for(const [x,y,w,h] of cutaways[key]) {
    if(key==='pool'){
      // Replace cutaway silhouettes with low island beds around the pool.
      planter([x,y,w,h]);
      for(let j=0;j<w/52;j++){
        const px=x+20+j*48,py=y+20+rnd(Math.max(1,h-55));
        if(px>x+w-18)break;
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          for(let k=0;k<14;k++){
            const u=px+k*Math.cos(a),v=py+k*Math.sin(a)*.76;
            r(u,v,6,6,'#124039');
            r(u-2,v-4,6,6,i%2?'#71ad65':'#4a9459');
            r(u-2,v-4,4,2,'#b3cc74');
          }
        }
        r(px,py-4,5,6,'#f6ca6d');
      }
      continue;
    }
    // Side walls and brass cap along every inside corner.
    const top=y===76;
    const side=x<500?x+w:x;
    const edge=top?y+h:y;
    r(x,y,w,h,'#101b2c');r(x,y,w,8,'#0b1322');
    frame(side-6,y-2,12,h+4,'#52677a');
    r(side-4,y,4,h,cream);
    frame(x,edge-6,w,12,'#586172');
    r(x+2,edge-4,w-4,4,'#e5ce9f');
    if(top){
      frame(x,edge+6,w,14,'#4f4d59');
      r(x+4,edge+8,w-8,4,'#827363');r(x,edge+20,w,4,shadow);
    }
    frame(side-8,edge-8,16,16,brass);r(side-4,edge-4,8,8,cream);
  }
  ctx.restore();
}

export function animateCampus(g:Phaser.GameObjects.Graphics,key:CampusKey,time:number) {
  const tick=Math.floor(time/100);
  if(key==='reception'){
    for(const sign of [-1,1])for(let j=0;j<10;j++){
      const d=(j*5+tick*2)%50;
      g.fillStyle(0xe1fffa,.82).fillRect(786+sign*(d+6),330+d*d/40-d*.36,4,4);
    }
    for(const x of [354,490,626])g.fillStyle(tick%28<4?0xffdb95:0x69edb4).fillRect(x+6,366,10,4);
  }else if(key==='pool'){
    for(let i=0;i<7;i++){
      const px=210+i*54,py=175+(i%3)*71;
      const a=((time/2600)+i*.21)%1;
      g.lineStyle(2,0xb7fff1,.31*(1-a)).strokeEllipse(px,py,16+51*a,6+18*a);
    }
    for(let j=0;j<9;j++){
      const u=163+j*46;
      for(let k=0;k<6;k++)g.fillStyle(0xc7f8fd,.18-.025*k)
        .fillRect(u+Math.sin(time/550+k)*6,162+k*8,11+5*Math.cos(k+tick*.28),4);
    }
    for(let i=0;i<56;i++){
      const x=166+(i*46+tick*2)%412;
      g.fillStyle(0xf2fffc,.16+((tick+i)%9)*.045).fillRect(x,164+(i*38)%196,6+i%5*2,2);
    }
  }else if(key==='atrium'){
    for(let i=0;i<18;i++){
      const x=322+(i*68+Math.round(12*Math.sin(tick*.12+i)))%356;
      const y=(i%2?410:188)+(i*17+tick)%60;
      g.fillStyle(0xffe8a0,.12).fillRect(x-3,y-3,8,8).fillStyle(0xfff8b6,.84).fillRect(x,y,2,2);
    }
  }else{
    g.fillStyle(0x76f3b6).fillRect(934,252,4+(tick%24),4);
    g.fillStyle(0xf89d55,tick%24<8?.75:.2).fillRect(944,210,10,6);
  }
}
