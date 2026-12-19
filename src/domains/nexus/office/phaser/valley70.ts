import {ride} from './transit';

type Canvas=CanvasRenderingContext2D;
export type Bank='north'|'south';
const {sin,cos,round,PI}=Math;
const ink='#172437',sand='#eed6ac',honey='#ffce70',foam='#b3f7e7';
const clamps=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const p=clamps(v);return p*p*(3-2*p);};

/** The middle of each shot has a side trip. Keep its endpoints on the main avenue. */
export function riverPath(index:number,elapsed:number,seconds:number,locked:boolean){
  const t=locked?0:(elapsed-6000)/Math.max(1,seconds*1000-6000);
  const excursion=ease(t/.37)*ease((1-t)/.37);
  const bank:Bank=index%3===1||index%6===5?'north':'south';
  const y=excursion*(bank==='north'?-331:336);
  const x=excursion*(index%2===0?1:-1)*(t<.5?-58:64)*Math.abs(sin(2*PI*t));
  return {bank,x,y};
}

function tools(c:Canvas,night:boolean){
  const grass=night?'#264153':'#93bd68',lawn=night?'#304c59':'#b3cb71';
  const path=night?'#536179':'#dfc49b',glow=night?'#ffd16e':'#fdf2c6';
  const gray=night?'#6d7288':'#a9a397';
  function r(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function panel(x:number,y:number,w:number,h:number,color:string){
    r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,color);r(x+1,y+1,w-2,1,'#ffffff44');
    r(x+1,y+h-3,w-2,2,'#08203442');
  }
  function oval(x:number,y:number,w:number,h:number,col:string){
    for(let j=-h;j<=h;j++){
      const a=round(w*Math.sqrt(1-(j/h)**2));
      r(x-a,y+j,2*a+1,1,col);
    }
  }
  function tree(x:number,y:number,i:number){
    const blossom=i%6===1;
    const shade=night?'#13283d':blossom?'#883f5a':'#20544b';
    const main=night?blossom?'#76495f':'#1f5358':blossom?'#db7087':'#43885d';
    const hi=night?blossom?'#b67391':'#347165':blossom?'#ffc185':'#93c763';
    oval(x+3,y,17,4,'#14203847');panel(x-3,y-19,6,20,'#754636');
    for(const [cx,cy,m] of [[-8,-18,10],[7,-19,10],[0,-26,12]]){
      oval(x+cx,y+cy,m,m-1,ink);oval(x+cx,y+cy,m-1,m-2,shade);
      oval(x+cx-1,y+cy-2,m-2,m-4,main);oval(x+cx-2,y+cy-5,m-4,3,hi);
      for(let k=0;k<4;k++)r(x+cx-6+3*k,y+cy+sin(i*k)*4,2,2,hi);
    }
  }
  function lamp(x:number,y:number){
    r(x-3,y-3,7,4,ink);r(x-1,y-25,3,23,ink);
    panel(x-4,y-31,9,9,glow);r(x-5,y-32,11,2,ink);
    if(night){
      const g=c.createRadialGradient(x,y-25,1,x,y-25,24);
      g.addColorStop(0,'#ffe0a678');g.addColorStop(1,'#ffa23500');
      c.fillStyle=g;c.fillRect(x-24,y-49,48,48);
      oval(x,y-1,13,3,'#ffbb5133');
    }
  }
  function bench(x:number,y:number){
    oval(x+3,y,19,3,'#18234042');
    for(const d of [-14,12])r(x+d,y-16,3,16,ink);
    for(let i=0;i<3;i++)panel(x-17,y-15+i*4,34,5,i===2?'#dd8d4c':'#ae6946');
  }
  return {r,panel,oval,tree,lamp,bench,grass,lawn,path,glow,gray};
}

// Cached 500 px tiles. The extra 60 px of the north tile replace the skyline
// behind the shop roofs while the camera rises.
export function landscape70(c:Canvas,index:number,bank:Bank,night:boolean){
  const {r,panel,oval,tree,lamp,bench,grass,lawn,path,glow,gray}=tools(c,night);
  const asphalt=night?'#263146':'#58616a';
  const offset=bank==='north'?60:0;
  r(0,offset,500,360,grass);
  if(bank==='north')r(0,60,500,55,night?'#303c55':'#87a79a');
  for(let j=0;j<420;j++){
    const x=(37*j+index*19)%500,y=(113*j+index*61)%360+offset;
    if(y>=offset+45||!offset)r(x,y,3+(j%3),1,j%3?lawn:'#22334822');
  }
  if(bank==='north'){
    // Ridge, stepped retaining walls, elevated local railway.
    for(let x=0;x<500;x+=2){
      const ridge=86-round(17*sin(4*PI*x/500)+5*cos(14*PI*x/500));
      r(x,ridge,2,130-ridge,night?'#1e3549':'#517b63');
      r(x,ridge,2,3,night?'#486175':'#9ab466');
    }
    for(let i=0;i<10;i++){
      const x=25+50*i;
      if((i+index)%3)tree(x,134,2*i);
      panel(x-5,130,10,48,gray);r(x-4,142,8,22,'#11213066');
    }
    panel(-1,128,502,14,gray);r(0,127,500,2,ink);
    for(let x=8;x<500;x+=20)r(x,131,3,8,'#d4dece77');
    for(let row=0;row<2;row++){
      const y=222+row*93;
      r(0,y-21,500,20,path);r(0,y,500,13,ink);
      for(let x=0;x<500;x+=20)panel(x,y,21,12,gray);
      r(0,y+13,500,5,'#19203355');
      for(const x of [76,388]){
        for(let j=0;j<7;j++)panel(x,y-8+j*4,36,5,j%2?path:gray);
        for(const d of [-2,36])panel(x+d,y-10,3,29,ink);
      }
      for(let x=24;x<500;x+=100)lamp(x,y-2);
    }
    for(const x of [32,132,363,467]){
      for(let j=0;j<3;j++)tree(x+j*6-8,184+j*8,index+x+j);
      bench(x,285);tree(x+11,360,index+x);
    }
    for(const x of [36,148,353,468])for(const side of [-1,1]){
      const y=239, a=x+side*10;
      oval(a,y,8,5,night?'#293946':'#36765a');
      for(let j=0;j<4;j++)r(a+sin(j*6.9)*6-4,y+cos(j)*3,2,3,(j+index)%3?glow:'#ec7d98');
    }
    // Pergola on an octagonal paved belvedere.
    const canopy=['#cb5c48','#388483','#656fa8','#cf8e42'][index%4];
    r(219,208,62,212,path);
    for(let j=0;j<3;j++)oval(250,275-j*3,77-j*3,21, j===0?ink:j===1?gray:path);
    for(const dx of [-48,-26,26,48])panel(250+dx,211,7,66,'#925837');
    for(let i=0;i<24;i++){
      const w=index%2?9+i*2:37+round(i*.8);
      r(250-w,185+i,2*w,2,ink);r(252-w,185+i,2*w-4,1,i%5===0?ink:canopy);
    }
    panel(189,208,122,9,canopy);panel(198,217,104,5,'#be8249');panel(246,176,8,10,honey);
    for(const x of [212,247,282]){r(x,220,1,8,ink);oval(x,230,5,7,glow);}
    bench(250,260);
    for(let x=19;x<500;x+=33)tree(x,405+round(7*sin(x)),index+x);
    for(const x of [155,342]){oval(x,327,32,10,ink);oval(x,326,30,9,lawn);
      for(let i=0;i<20;i++)r(x+sin(i*87)*23,324+cos(i*9)*5,3,3,i%2?'#ec697f':honey);}
  }else{
    // Avenue underpass, loop road and protected two-way cycle track.
    r(0,70,500,57,ink);r(0,72,500,53,asphalt);
    r(217,0,66,360,ink);r(219,0,62,360,asphalt);
    for(let x=0;x<500;x+=25)r(x,98,12,1,sand);
    for(let y=0;y<360;y+=18)r(249,y,2,10,sand);
    oval(250,99,75,58,ink);oval(250,99,73,56,asphalt);
    for(let j=0;j<32;j++)r(250+57*cos(j*PI/16),99+42*sin(j*PI/16),3,2,sand);
    oval(250,99,39,29,ink);oval(250,98,37,28,gray);oval(250,96,34,25,lawn);
    oval(250,102,24,14,ink);oval(250,100,22,13,night?'#4185a6':'#69d4d9');
    panel(246,78,8,24,gray);oval(250,80,12,6,ink);oval(250,78,11,5,glow);
    panel(205,0,90,24,gray);r(217,6,66,19,ink);
    for(let x=219;x<282;x+=12)r(x,6,4,2,glow);
    for(const x of [28,67,112,386,431,473]){
      tree(x,37+round(sin(x)*6),index+x);lamp(x,67);
      if(x%2===0)bench(x,154);else tree(x,155,index+x);
    }
    for(const x of [155,344]){tree(x,65,index);lamp(x,152);}
    r(0,164,500,25,ink);r(0,166,500,21,night?'#27576b':'#3c927e');
    for(let i=0;i<500;i+=20)r(i,176,10,1,foam);
    for(const x of [215,279])for(let y=165;y<=183;y+=6)r(x,y,7,3,sand);
    // Water gradient, tiled embankments and bridge footpaths.
    r(0,190,500,144,ink);r(0,203,500,118,night?'#193950':'#388f9f');
    for(let y=0;y<5;y++)r(0,203+y*4,500,4,'#17274b'+(60-y*10));
    for(let x=0;x<500;x+=20)for(const y of [191,321])panel(x,y,21,12,gray);
    for(let i=0;i<170;i++)r((i*37)%500,210+(i*27)%109,5+i%13,1,i%3?'#bce9dc40':'#25396038');
    r(196,203,111,118,'#12183b55');
    panel(199,189,102,147,gray);r(219,189,62,147,asphalt);
    for(let y=189;y<340;y+=16){
      r(249,y,2,8,sand);
      for(const x of [202,291])panel(x,y,7,9,ink);
    }
    for(const x of [205,294])for(const y of [209,267,323])lamp(x,y);
    for(const x of [21,110,387,473])tree(x,359,index+x);
  }
}

export function animate70(c:Canvas,index:number,bank:Bank,t:number,night:boolean){
  const {r,panel,oval,glow}=tools(c,night);
  if(bank==='north'){
    const offset=(t*59+index*500)%1000;
    for(let j=0;j<4;j++){
      const x=742-j*68-offset;
      if(x< -68||x>500)continue;
      panel(x,104,68,21,'#c65c45');panel(x+3,101,60,5,'#d4e6d8');
      r(x+1,117,66,3,sand);
      for(let k=0;k<5;k++)panel(x+4+k*12,107,10,9,night?glow:'#65869c');
      for(const d of [6,49])panel(x+d,124,11,3,ink);
    }
    const balloon=94+sin(t*.21+index)*37;
    const y=60+8*sin(t*.7);
    if(index%2===1){
      for(const d of [-6,6])r(balloon+d,y+15,1,10,ink);
      panel(balloon-6,y+24,13,7,'#bb8045');oval(balloon,y,18,20,ink);
      oval(balloon,y,17,19,'#e97d55');oval(balloon,y,10,19,sand);oval(balloon,y,4,19,'#d95a46');
    }
    ride(c,(t*31)%500,308,'bike',1,t*1000,night);
  }else{
    // Small ferry, under the stone bridge, with a broken wake.
    c.save();c.beginPath();c.rect(0,202,199,118);c.rect(301,202,199,118);c.clip();
    const x=(t*18)%500;
    const y=254+sin(t*2)+index%3*13;
    for(let j=0;j<60;j++)r((j*73+t*6)%500,213+j*27%105,6+4*sin(j+t),1,'#d9fff894');
    for(let j=0;j<9;j++)r(x-j*7,y+9+sin(t*4+j)*3,4,1,foam);
    oval(x,y+8,28,4,'#12264170');panel(x-25,y-3,51,10,'#cd593f');
    panel(x-17,y-13,30,11,sand);r(x-20,y-15,36,3,ink);
    for(let j=0;j<4;j++)r(x-15+j*7,y-11,5,5,night?glow:'#327388');
    c.restore();
    for(let i=0;i<8;i++){
      const p=(t*1.1+i*.21)%1;
      r(250+(i%2?-1:1)*(6+13*p),80+p*19-sin(p*PI)*(8+i),2,3,foam);
    }
    for(let i=0;i<2;i++){
      const p=(t*.063+i*.5)%1;
      const angle=PI*(1-p)*2;
      const x=250+56*cos(angle),y=98+40*sin(angle);
      c.save();c.translate(round(x),round(y));c.scale(.62,.62);c.rotate(angle-PI/2);
      ride(c,0,0,'car',1,t*1000,night);
      c.restore();
    }
    // Bridge traffic stays on either side of the median and slows at the crossing.
    for(let j=0;j<2;j++){
      const phase=(t*.096+index*.36+j*.51)%1;
      if(phase>.67)continue;
      const y=round(217+((j?1-phase:phase+.33)-.33)*256);
      const x=235+29*j;
      const paint=['#db6749','#469597','#dcab4b','#bdc5c9'][(index+j)%4];
      panel(x-8,y-14,17,29,paint);
      panel(x-7,y-8,15,16,night?'#2e486c':'#345466');
      panel(x-6,y-4,13,8,paint);
      for(const d of [-6,4]){r(x+d,y+(j?-13:11),3,2,glow);r(x+d,y+(j?11:-13),3,2,'#ff7567');}
    }
    ride(c,(t*40)%500,181,'bike',1,t*1000,night);
    ride(c,500-(t*37)%500,171,'bike',-1,t*1000,night);
  }
}
