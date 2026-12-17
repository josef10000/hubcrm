import type Phaser from 'phaser';

type Canvas = CanvasRenderingContext2D;
type Graphics = Phaser.GameObjects.Graphics;
const dark='#1b1c31', milk='#fff5d6', amber='#ffc879', teal='#6cedd7', pink='#ff7694';
const lanes=[192,396,600,804];
const shades=[teal,pink,amber,'#b6a1ff'];
function tools(c:Canvas){
  function r(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function orb(x:number,y:number,radius:number,color:string){
    for(let i=-radius;i<=radius;i+=2){
      const dx=Math.round(Math.sqrt(radius*radius-i*i));
      r(x-dx,y+i,2*dx,2,color);
    }
  }
  function box(x:number,y:number,w:number,h:number,face:string,edge:string){
    r(x+5,y+8,w,h,'#14172953');r(x,y,w,h,dark);
    r(x+3,y+3,w-6,h-7,face);r(x+3,y+4,w-6,3,edge);
    r(x+3,y+h-12,w-6,7,'#10122550');r(x+w-9,y+6,6,h-11,'#10122536');
  }
  function boards(x:number,y:number,w:number,h:number,color:string){
    r(x,y,w,h,color);
    for(let j=0;j<w;j+=12){
      r(x+j,y,2,h,'#44213845');r(x+j+2,y,1,h,'#fff9be55');
      for(let k=(j*17)%68;k<h;k+=68)r(x+j,y+k,12,1,'#41243750');
    }
  }
  function couch(x:number,y:number,color:string){
    box(x,y,180,72,color,'#ffd095');
    for(let i=0;i<3;i++)box(x+12+52*i,y+20,52,46,color,'#ffffff55');
    for(const dx of [2,164])box(x+dx,y+13,14,50,color,'#ffffff55');
  }
  function glow(x:number,y:number,color:string){
    const g=c.createRadialGradient(x,y,0,x,y,85);
    g.addColorStop(0,color+'60');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(x-85,y-85,170,170);
  }
  return {r,orb,box,boards,couch,glow};
}
function base(c:Canvas,color:string){
  const art=tools(c),{r}=art;
  r(0,76,1000,564,color);
  for(let y=80;y<636;y+=16)for(let x=0;x<990;x+=16){
    r(x,y,4,2,'#ffffff18'); r(x+6,y+6,2,4,'#0a192c42');
  }
  return art;
}
export function bowling(c:Canvas){
  const {r,box,couch,boards,orb,glow}=base(c,'#3e3556');
  for(const x of [30,906]){
    box(x,160,60,280,'#25243a','#8d839f');
    for(let i=0;i<6;i++){
      const y=191+i*41;
      orb(x+30,y,18,dark);orb(x+30,y,15,shades[i%4]);
      orb(x+25,y-6,4,milk);orb(x+34,y-4,2,dark);orb(x+38,y+2,2,dark);
      r(x+4,y+17,52,3,'#826385');
    }
  }
  lanes.forEach((x,i)=>{
    const light=shades[i];
    box(x-90,80,180,343,'#38394d',light);
    boards(x-64,134,128,281,'#daa064');
    for(const side of [-1,1]){
      r(x+side*75-6,133,12,282,'#151c31');r(x+side*75,134,2,282,light);
    }
    for(let j=-3;j<=3;j++){
      const y=330+Math.abs(j)*8;
      r(x+j*15-1,y,3,5,dark);r(x+j*15-3,y+4,7,2,dark);
    }
    r(x-64,403,128,4,'#86345c');
    box(x-83,84,166,50,'#222139',light);
    for(let j=0;j<7;j++)for(let k=0;k<=j;k++)r(x-30+j*9,100+k*3-j,5,2,light);
    r(x-64,120,128,4,light);glow(x,122,light);
    r(x-60,495,120,3,light);
  });
  couch(66,524,'#b94d6a');couch(750,524,'#b94d6a');
}
export function rollers(g:Graphics,t:number,occupied:Set<number>,_online?:boolean,elapsed?:ReadonlyMap<number,number>){
  lanes.forEach((x,i)=>{
    const p=occupied.has(i)?(Math.max(0,(elapsed?.get(i)??t)%4500-450))/4050:0;
    const hit=Math.max(0,Math.min(1,(p-.57)*6));
    for(let row=0;row<4;row++)for(let k=0;k<=row;k++){
      const dx=k-row/2,b=x+dx*(19+hit*12),y=200-row*15-hit*(9+k*5);
      const w=hit*10;
      g.fillStyle(0x4f324e,.5).fillEllipse(b,y+2,16+w,7)
        .fillStyle(0xfff5e1).fillRoundedRect(b-6,y-16+w,12+w,16-w,4)
        .fillRect(b-3,y-24+w,6,12).fillStyle(0xe94157).fillRect(b-3,y-20+w,6,3);
    }
    if(p>0 && p<.61){
      const y=430-Math.min(1,p/.59)*232;
      g.fillStyle(0x352445,.5).fillEllipse(x,y+6,24,10).fillStyle(0x183461).fillCircle(x,y,12)
        .fillStyle(0x68dcea).fillCircle(x-4,y-5,4).fillCircle(x+4,y+7*Math.sin(p*48),2);
    }
  });
}
export function court(c:Canvas){
  const {r,box,boards,orb}=base(c,'#245159');
  // Beyond the baseline the wire mesh leaves the skyline visible.
  r(0,64,1000,34,'#487b53');
  for(let x=0;x<1000;x+=14){
    for(let j=0;j<36;j+=2){
      r(x+j,58+j,2,2,'#1f3f46bd'); r(x-j,58+j,2,2,'#c6efcf66');
    }
  }
  for(let x=10;x<1000;x+=70){
    r(x,51,6,46,dark);r(x+1,52,2,45,'#a0a786');
  }
  r(0,55,1000,4,'#264959');r(0,57,1000,1,'#bad9b0');
  for(const x of [74,420,566,910]){
    r(x-3,19,6,78,dark);r(x-2,19,2,78,'#8296a1');
    box(x-32,16,64,25,'#657581','#b1bab9');
    for(let i=0;i<6;i++)r(x-25+i*9,22,7,11,'#fff8cc');
  }
  boards(36,100,408,390,'#d09262');
  r(540,100,408,390,'#408871');
  for(let k=0;k<5;k++)r(540+84*k,100,42,390,'#65b87c55');
  for(const x of [240,744]){
    for(const s of [-1,1]){
      r(x+s*180,130,3,333,milk);r(x-180,296+s*166,180,3,milk);r(x,296+s*166,180,3,milk);
    }
    r(x-88,130,176,108,x===240?'#ad5944':'#2c6b57');
    for(const dx of [-88,88])r(x+dx,130,3,108,milk);
    r(x-88,238,179,3,milk);
    for(const rad of [50,161]){
      for(let j=0;j<180;j++){
        const a=Math.PI*j/180;
        r(x+rad*Math.cos(a), (rad===50?238:132)+rad*Math.sin(a),4,4,milk);
      }
    }
    const stand=x===240?153:831;
    for(let row=0;row<2;row++){
      const y=530+row*29;
      box(stand-105,y,210,31,'#806c59',amber);
      for(let j=0;j<6;j++){
        const u=stand-99+j*33;
        box(u,y+2,30,25,j%2?'#507499':'#4c8990',milk);
        r(u+4,y+9,22,8,'#81b4b8');
        if((j+row*3+stand)%4===0){
          const hair=j%2?'#472f29':'#af5b40';
          orb(u+15,y+2,10,hair);
          r(u+6,y+10,18,10,j%2?'#e7784c':'#e5c87c');
          r(u+13,y+10,4,10,milk);
        }
      }
    }
    for(const dx of [-1,1])r(stand+dx*105,526,3,59,'#abc6ce');
  }
  for(let k=0;k<4;k++)r(486,96+k*80,12,72,amber);
  box(168,100,144,44,'#6fa4aa',milk);
  r(209,113,62,22,milk);r(212,116,56,19,'#47778b');
  for(let j=0;j<6;j++)r(222+j*7,145,2,27,milk);
  r(217,143,46,6,'#f25735');r(220,168,40,3,milk);
  r(648,98,192,62,'#234159');
  for(let i=0;i<20;i++)r(648+i*10,98,2,62,'#faffff66');
  for(let i=0;i<7;i++)r(648,98+i*10,192,2,'#faffff66');
  r(648,98,192,6,milk);r(648,98,6,69,milk);r(834,98,6,69,milk);
  for(const x of [240,744])orb(x,414,4,milk);
}
export function shots(g:Graphics,t:number,occupied:Set<number>,_online?:boolean,elapsed?:ReadonlyMap<number,number>,sky?:{daylight:number}){
  const dark=1-(sky?.daylight??1);
  if(dark>.01)for(const x of [74,420,566,910]){
    g.fillStyle(0xfff0a9,.09*dark).fillTriangle(x,24,x-96,290,x+96,290);
    g.fillStyle(0xfff7cd,.15*dark).fillEllipse(x,290,196,72);
    g.fillStyle(0xfff1b9,.12*dark).fillEllipse(x,26,106,50);
  }
  for(const [i,x,y] of [[0,144,324],[1,336,384],[2,648,384],[3,840,312]]){
    if(!occupied.has(i))continue;
    const hoop=i<2;
    const u=((elapsed?.get(i)??t)%3800)/3800;
    const p=Math.min(1,Math.max(0,1-Math.abs((u-.55)*2.55)));
    const bx=x+((hoop?240:744+(i===2?37:-37))-x)*p;
    const by=y-14+((hoop?155:136)-y)*p;
    const h=hoop?15+68*Math.sin(p*Math.PI):4+14*Math.abs(Math.sin(p*8));
    g.fillStyle(0x151932,.35).fillEllipse(bx,by,22,9).fillStyle(0x282231).fillCircle(bx,by-h,11)
      .fillStyle(hoop?0xff8743:0xf2edd6).fillCircle(bx,by-h,9).fillStyle(0x302740);
    if(hoop)g.fillRect(bx-1,by-h-9,2,18).fillRect(bx-9,by-h-1,18,2);
    else g.fillCircle(bx+4*Math.cos(u*42),by-h+3*Math.sin(u*42),4);
  }
}
export function studio(c:Canvas){
  const {r,box,couch,orb,glow,boards}=base(c,'#31263b');
  boards(34,90,932,339,'#895445');
  r(34,421,932,10,'#311d30');r(34,422,932,3,amber);
  for(let x=0;x<1000;x+=14){
    r(x,76,14,68,'#6c263e');r(x,76,3,70,'#391833');r(x+5,76,4,64,'#bb455a');
  }
  for(const x of [90,906]){
    box(x-40,168,80,144,'#282539','#91818a');
    for(const y of [204,269]){
      orb(x,y,31,dark);orb(x,y,26,'#4e4760');orb(x,y,18,'#332940');orb(x,y,10,'#716b81');
    }
  }
  for(const x of [240,756]){
    box(x-72,219,144,60,'#303342',pink);
    for(let i=0;i<22;i++){
      r(x-65+6*i,240,5,25,milk);
      if(i%7!==2 && i%7!==6)r(x-61+6*i,240,4,14,dark);
    }
    for(let i=0;i<8;i++)r(x-56+i*15,231,9,5,shades[i%4]);
    glow(x,111,x===240?pink:teal);
  }
  r(496,313,5,41,dark);r(488,350,28,5,dark);orb(499,310,8,dark);r(495,306,8,6,milk);
  for(const [x,y,radius] of [[504,187,33],[470,225,21],[536,225,21],[442,189,21],[566,189,21]]){
    const brass=x===442||x===566;
    orb(x,y+6,radius,dark);orb(x,y,radius,brass?amber:'#af4550');
    orb(x,y,radius-4,brass?'#d98753':milk);orb(x,y,4,brass?dark:'#deb998');
  }
  couch(84,490,'#844a6c');couch(738,490,'#844a6c');
  for(let i=0;i<6;i++){
    const x=164+134*i;
    box(x,80,35,29,'#353041',dark);r(x+5,103,25,7,shades[i%4]);
    glow(x+18,108,shades[i%4]);
  }
}
export function band(g:Graphics,t:number,occupied:Set<number>){
  for(const [i,x,y] of [[0,240,250],[1,504,208],[2,756,250],[3,500,310]]){
    if(!occupied.has(i))continue;
    const frame=(Math.floor(t/192)+i)%8;
    if(i===1){
      const dx=frame%2===0?-34:32;
      g.fillStyle(0xffad63,.7).fillCircle(x+dx,y+17,12)
        .lineStyle(4,0xffcb91).lineBetween(x+dx/2,250,x+dx,y+17);
    }else if(i!==3){
      for(const offset of [-55,4])g.fillStyle(0x40eada).fillRect(x+offset+frame*6,241,5,24);
    }
    for(let n=0;n<3;n++){
      const phase=(t/1300+n/3)%1;
      const fx=x+Math.sin(phase*7)*12+50, fy=y-25-60*phase;
      g.fillStyle(0xffdf88,1-phase).fillEllipse(fx,fy,9,7).fillRect(fx+2,fy-14,3,14).fillRect(fx+5,fy-14,5,3);
    }
  }
}
