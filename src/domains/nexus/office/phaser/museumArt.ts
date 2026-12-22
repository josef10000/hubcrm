import {exhibits} from '../museumFloor';

type Canvas=CanvasRenderingContext2D;
const ink='#21263a', shadow='#16203266', gold='#e0b06c', light='#ffe7ad',dark='#644439';
function paint(c:Canvas){
  return (x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x,y,w,h);
  };
}

export function drawMuseum(c:Canvas){
  const r=paint(c);
  r(0,76,1000,564,'#101622');
  c.save();
  c.beginPath();
  const contour=[[154,76],[846,76],[846,172],[932,172],[932,356],[832,356],[832,482],[720,482],[720,640],[280,640],[280,482],[168,482],[168,356],[68,356],[68,172],[154,172]];
  for(const [x,y] of contour)c.lineTo(x,y);
  c.closePath();
  c.lineJoin='miter';
  for(const [w,col] of [[18,ink],[14,'#ada8a9'],[10,'#e9dac0'],[4,'#8f7881']] as const){
    c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  c.clip();
  r(0,76,1000,564,'#736365');
  for(let y=76;y<640;y+=36)for(let x=0;x<1000;x+=48){
    const tone=(y*31+x*17)%7;
    r(x,y,47,35,tone<3?'#d3bfa2':'#dfccaf');
    r(x,y,47,2,'#fff8dc80');r(x,y,2,35,'#fffce333');
    r(x+9+tone,y+11,10,1,'#9576792a');r(x+5+tone,y+12,6,2,'#95767928');
    r(x+44,y+32,6,6,'#765a50');
  }
  for(const [x,y,w,h] of [[450,124,100,530],[111,289,778,64],[318,391,364,143]]){
    r(x,y,w,h,'#512e37');r(x+3,y+3,w-6,h-6,'#c59065');r(x+6,y+6,w-12,h-12,'#663042');
    for(let a=x+12;a<x+w-9;a+=16)for(let b=y+12;b<y+h-9;b+=16)r(a,b,3,3,'#ffd59435');
  }
  for(const x of [160,674]){
    r(x,76,166,59,ink);r(x+3,76,160,54,'#466266');
    for(let dx=9;dx<159;dx+=15)r(x+dx,76,3,49,'#223e4999');
    r(x+3,123,160,4,gold);
    for(const dx of [17,109]){
      r(x+dx,82,40,34,dark);r(x+dx+2,84,36,30,gold);r(x+dx+5,87,30,24,'#7aa19e');
      r(x+dx+8,92,6,6,light);
      for(let j=0;j<30;j++){const h=4+Math.floor(10*Math.abs(Math.sin(j/7)));r(x+dx+5+j,111-h,1,h,'#324855');}
    }
    for(const dx of [0,158]){r(x+dx,76,9,59,'#e3ceb2');r(x+dx,77,3,56,'#fff2d5');}
  }
  for(const x of [96,904,197,803]){
    const y=x<120||x>880?223:436;
    r(x-17,y+5,37,8,shadow); r(x-13,y-15,26,25,dark);r(x-9,y-12,18,20,'#b27451');
    for(let i=0;i<12;i++){const dx=Math.round(Math.sin(i*4)*13),dy=i*3;
      r(x+dx-10,y-23-dy,21,14,'#1e4642'); r(x+dx-7,y-24-dy,15,10,i%2?'#62844e':'#418166');r(x+dx-6,y-24-dy,8,3,'#a7b576');}
  }
  for(const x of [295,617])for(let i=0;i<3;i++){
    r(x,501+i*7,88,7,'#7f6563');r(x,501+i*7,88,4,'#f3dfc1');
  }
  c.restore();
}

// Separate sprites allow visitors to walk behind the glazing.
export function showcase(index:number,achieved?:boolean){
  const canvas=document.createElement('canvas');canvas.width=132;canvas.height=126;
  const c=canvas.getContext('2d')!,r=paint(c);
  const tint=['#ffd775','#c08a64','#bed7e6','#e4a95e','#92decf','#ac97ce','#75b594','#e68664','#a3c8ef'][index];
  r(9,100,116,15,'#21142d55');r(15,81,102,29,ink);r(18,84,96,22,dark);
  r(19,84,94,4,gold);r(19,105,94,2,'#9e6543');r(24,90,84,13,'#322a32');
  r(17,12,98,72,ink);r(20,15,92,66,'#385057');r(23,19,86,59,'#53676d');
  for(let i=0;i<15;i++)r(28-i,20+4*i,76+2*i,3,'#eaf9ff09');
  r(14,9,104,9,ink);r(17,11,98,4,light);r(23,74,86,6,'#af7a58');
  r(39,70,54,7,ink);r(43,71,46,3,gold);
  if(achieved===false){
    r(52,37,28,24,ink);r(56,41,20,16,'#53676d');r(47,47,38,21,ink);
    r(49,49,34,17,'#738490');r(63,52,6,6,ink);r(65,57,2,6,ink);
  }else if(index<5){
    for(const dx of [36,77]){
      r(dx,30,19,18,gold);r(dx+3,33,13,12,'#53676d');r(dx+5,47,11,4,gold);
    }
    r(60,47,12,21,dark);r(62,48,7,18,tint);r(50,65,32,5,tint);
    for(let i=0;i<7;i++){
      const x=45+Math.floor(i*i/3);
      r(x,28+4*i,132-2*x,5,dark);r(x+2,28+4*i,128-2*x,4,tint);r(x+5,28+4*i,5,4,light);
      r(123-x,28+4*i,6,4,'#512c3e55');
    }
    r(42,26,48,5,light);r(64,35,4,12,light);r(60,39,12,4,light);
  }else{
    r(43,26,46,43,ink);r(45,28,42,39,gold);r(48,31,36,33,'#273347');
    const symbol=['','', '', '', '', '◆','♟','↗','◷'][index];
    c.font='bold 27px system-ui';c.textAlign='center';c.fillStyle=tint;c.fillText(symbol,66,57);
  }
  for(let i=0;i<17;i++){r(84-i,19+i*2,9,2,'#f2ffff38');r(98-i,19+i*2,3,2,'#ffffff54');}
  r(21,19,2,54,'#b6eaff88');r(108,19,2,54,'#ffffff8c');
  c.font='bold 11px system-ui';c.fillStyle=light;c.textAlign='center';c.fillText(exhibits[index][2],66,101,80);
  if(achieved){
    for(const [x,y] of [[32,34],[99,60],[87,23]]){
      r(x-4,y,9,2,light);r(x,y-4,2,10,light);
    }
    r(19,82,94,2,'#fff8ac');r(18,108,96,3,tint)
  }
  return canvas;
}
