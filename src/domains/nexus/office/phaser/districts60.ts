// The panorama owns the sky, road and pedestrians. All coordinates here are
// local to one 500 px block. A cached façade layer leaves the signs dynamic.
type Canvas=CanvasRenderingContext2D;
const centres=[85,250,415];
const ink='#17233a',shade='#10193656',shine='#fffce15e',gold='#ffd57a';
const names=[
  ['Galeria','Mercado central','Empório'],
  ['Escritórios','Torre Central','Negócios'],
  ['Editora','Ateliê','Estúdio'],
  ['Pesquisa','Tecnologia','Laboratório'],
  ['Distribuição','Logística','Expedição'],
  ['Investimentos','Bolsa','Finanças'],
];
const accents=[
  ['#fd7c61','#43c39d','#ffc062'],['#79d6ff','#ebca87','#77daba'],
  ['#ef7473','#f8c360','#c192ed'],['#7a9bff','#56f4dd','#cc87ff'],
  ['#eeb447','#ff8151','#61bdc7'],['#fbd192','#f5b957','#e4b96a'],
];

function brush(c:Canvas,night:boolean){
  c.save();c.beginPath();c.rect(0,25,500,181);c.clip();c.imageSmoothingEnabled=false;
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  const box=(x:number,y:number,w:number,h:number,color:string)=>{
    r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,color);
    r(x+1,y+1,w-2,1,shine);r(x+1,y+h-2,w-2,1,shade);
  };
  function oval(x:number,y:number,w:number,h:number,color:string){
    for(let line=-h;line<=h;line++){
      const dx=Math.round(w*Math.sqrt(1-line*line/(h*h)));
      r(x-dx,y+line,dx*2+1,1,color);
    }
  }
  function glow(x:number,y:number,d:number){
    if(!night)return;
    const light=c.createRadialGradient(x,y,0,x,y,d);
    light.addColorStop(0,'#ffdd7854');light.addColorStop(1,'#ffb85000');
    c.fillStyle=light;c.fillRect(x-d,y-d,2*d,2*d);
  }
  return {r,box,oval,glow};
}

export function paintDistrict60(c:Canvas,index:number,night:boolean,level:number){
  const {r,box,oval,glow}=brush(c,night);
  const ivory=night?'#8b96ad':'#ffedca',slate=night?'#344560':'#6f8096';
  const brick=night?'#703e58':'#c3654b',glass=night?'#27395d':'#41788b';
  const pane=night?'#355577':'#82c2cc',steel=night?'#546788':'#afbcc2';
  const green=night?'#215462':'#428457',light=night?'#3e7884':'#91c258';
  const accent=accents[index];
  // A second skyline fills in behind the original blocks as the city grows.
  r(0,99,500,93,night?'#26304e':'#879da6');
  for(let i=0;i<21;i++){
    const x=i*25, y=55+((i*23+index*5)%41)-Math.min(6,level)*2;
    const face=night?'#253249':'#7b97a3';
    r(x+6,y-4,14,5,face);r(x,y,24,110,face);r(x+18,y,6,105,shade);
    for(let a=1;a<18;a+=5)for(let b=y+4;b<155;b+=7){
      r(x+a,b,3,4,night?(a+b+i)%3?'#495776':'#edc777':'#bbd1ce');
    }
  }
  r(0,176,500,30,night?'#3a4057':'#bfaea4');
  for(let y=176;y<=205;y+=6)for(let x=0;x<500;x+=20)r(x,y,19,5,night?'#4b5064':'#ddcbbb');

  function window(x:number,y:number,w:number,h:number,seed:number){
    const lit=night&&seed%3!==0;
    box(x,y,w,h,lit?'#e5a362':glass);
    r(x+2,y+2,w-4,h-5,lit?'#ffeab0':pane);
    r(x+2,y+2,w-4,3,shade);
    for(let k=0;k<h-8;k+=2)r(x+3+(h-8-k)/2,y+4+k,3,2,shine);
    r(x+Math.floor(w/2),y+1,1,h-2,ink);
    r(x+1,y+h-4,w-2,3,shade);
    if(seed%4===1)r(x+3,y+h-7,3,5,slate);
  }
  function garden(x:number,y:number){
    oval(x,y,13,2,shade);
    box(x-8,y-12,17,12,brick);
    box(x-10,y-13,21,5,ivory);
    for(const d of [-6,6,0]){
      oval(x+d,y-17+(d?0:-7),7,7,ink);
      oval(x+d,y-18+(d?0:-7),6,6,green);
      oval(x+d-1,y-20+(d?0:-7),4,3,light);
    }
    for(let j=0;j<6;j++)r(x-8+j*3,y-18-j*4%7,3,2,j%2?'#fc8b7d':gold);
  }
  for(const [i,x] of centres.entries()){
    const color=accent[i],mid=i===1;
    const top=[[85,71,83],[61,39,58],[82,65,86],[64,50,73],[90,80,93],[64,54,66]][index][i];
    const wall=[mid?ivory:brick,steel,mid?brick:ivory,slate,steel,ivory][index];
    r(x-67,top+5,145,198-top,shade);
    box(x-70,top,140,199-top,wall);
    r(x+57,top+1,12,196-top,shade);
    r(x-69,top+1,4,191-top,shine);
    if(index===0||index===2){
      // Traditional arcade and a saw-tooth roof over the creative studios.
      for(let y=top+3;y<125;y+=5){
        for(let u=-65+(y%2)*6;u<57;u+=12)r(x+u,y,10,1,'#ffffff26');
      }
      if(index===0){
        for(let k=0;k<8;k++){
          box(x-73+k*4,top-3-k*3,146-8*k,5,mid?green:brick);
        }
        // Clock over the central market.
        if(mid){
          oval(x,top-13,13,13,ink);oval(x,top-13,11,11,ivory);
          r(x,top-21,2,9,ink);r(x,top-13,7,2,ink);
        }
      }else{
        for(let a=-69;a<69;a+=46){
          for(let k=0;k<11;k++){
            r(x+a+4*k,top-3-k*2,5,4+k*2,ink);
            r(x+a+4*k,top-1-k*2,4,2+k*2,k%2?glass:pane);
          }
        }
      }
      box(x-74,top-2,148,7,wall);
      for(let j=-2;j<=2;j++){
        window(x+j*25-10,top+9,20,112-top,j+4+i);
        box(x+j*25-11,120,22,4,steel);
      }
      if(index===2){
        for(let j=-2;j<=2;j++){
          r(x+j*25-9,top+10,18,6,color);
          r(x+j*25-9,top+16,18,2,shade);
        }
      }
    }else if(index===1||index===3){
      // Stepped glass towers, antennae and luminous vertical ribs.
      box(x-44,top-8,88,10,steel);box(x-30,top-12,61,6,slate);
      box(x-74,top,148,6,slate);
      for(let row=0;row<Math.floor((125-top)/14);row++){
        const y=top+6+row*14;
        for(let j=0;j<7;j++)window(x-62+j*18,y,17,13,j+row*2+i);
      }
      for(const u of [-69,63]){
        box(x+u,top-2,6,132-top,slate);r(x+u+2,top,2,128-top,color);
      }
      if(index===3){
        box(x-21,top+4,42,25,ink);
        for(let k=0;k<6;k++){
          r(x-12+k,top+11+k,3,2,color);r(x-12+k,top+21-k,3,2,color);
          r(x+10-k,top+11+k,3,2,color);r(x+10-k,top+21-k,3,2,color);
          r(x+2-k,top+9+2*k,2,2,ivory);
        }
      }
    }else if(index===4){
      // Warehouse roof trusses and translucent skylights.
      for(let k=0;k<15;k++)box(x-75+5*k,top-2*k,150-10*k,5,slate);
      for(let k=-60;k<=60;k+=6)r(x+k,top+6,2,122-top,shade);
      for(let k=-2;k<=2;k++)window(x+k*25-11,top+10,22,18,k+4);
      for(let k=-70;k<=60;k+=10)r(x+k,122,10,5,k%20?ink:gold);
    }else{
      // Granite façades with fluted pillars and a stepped pediment.
      for(let k=0;k<12;k++)box(x-73+6*k,top-k*2,146-k*12,5,ivory);
      box(x-74,top,148,7,steel);
      for(let k=-2;k<=2;k++)window(x+k*24-10,top+9,20,115-top,k+3);
      for(let k=-60;k<=60;k+=24){
        box(x+k-4,top+9,9,115-top,ivory);
        r(x+k,top+10,2,113-top,shade);
        box(x+k-6,top+5,13,6,steel);
        box(x+k-6,119,13,7,steel);
      }
      oval(x,top-7,8,8,ink);oval(x,top-7,6,6,gold);
    }
    // Roof equipment and landmarks distinguish neighbouring storefronts.
    if(index===1||index===3){
      if(!mid){
        const u=x+(i===0?-28:31);
        box(u-12,top-22,24,12,steel);
        for(let j=0;j<5;j++)r(u-9+j*4,top-19,2,6,ink);
        box(x+(i===0?19:-22),top-30,4,19,steel);
        r(x+(i===0?19:-22),top-31,4,3,'#ff7161');
      }else if(index===1){
        for(const u of [-48,43]){
          box(x+u,top-2,5,88,steel);
          r(x+u+1,top,1,84,gold);
        }
        box(x-18,top+18,36,16,ink);
        for(let d=0;d<5;d++){
          r(x-13+d*5,top+23-d%3,4,6+d%3,color);
        }
      }
    }else if(index===2){
      // Colour wheel rotunda over the central studio.
      if(mid){
        oval(x,top-4,17,17,ink);oval(x,top-4,15,15,ivory);
        for(let j=0;j<6;j++){
          const angle=j*Math.PI/3;
          oval(x+Math.cos(angle)*9,top-4+Math.sin(angle)*9,4,4,accents[j][j%3]);
        }
        oval(x,top-4,5,5,ink);
      }
    }else if(index===4){
      const u=x+(i===2?38:-38);
      box(u-8,top-28,16,14,slate);
      box(u-10,top-30,20,5,steel);
      for(let j=0;j<4;j++)r(u-6+j*3,top-24,2,5,shade);
      box(x-17,top-10,34,13,ink);
      for(let j=0;j<3;j++){
        for(let k=0;k<4;k++){
          r(x-13+10*j+k,top-8+k,4,2,color);
          r(x-13+10*j+k,top-2-k,4,2,color);
        }
      }
    }else if(index===5&&mid){
      box(x-44,top-3,89,7,gold);
      for(let j=0;j<4;j++)box(x-72+j*3,top+5+j*4,145-j*6,5,ivory);
    }
    // Recessed entrances and product displays.
    box(x-68,143,136,55,slate);
    box(x-16,155,32,43,pane);
    r(x-1,156,2,41,ink);r(x-4,176,2,9,gold);r(x+2,176,2,9,gold);
    box(x-22,196,44,4,steel);box(x-26,199,52,4,ivory);
    for(const d of [-42,42]){
      const u=x+d;
      window(u-21,156,42,36,i+1);
      if(index===4){
        for(let j=0;j<8;j++)r(u-19,158+4*j,38,3,steel);
        for(let j=0;j<3;j++){
          box(u-18+12*j,183-j*3,12,13+j*3,'#c48c55');
          r(u-14+12*j,184-j*3,3,4,'#ffe1a7');
        }
      }else if(index===0||index===2){
        for(let j=0;j<3;j++){
          const v=u-17+j*12;
          box(v,176-j*3,10,13+j*3,accent[(j+i)%3]);
          r(v+3,178-j*3,4,3,ivory);
        }
      }else{
        box(u-9,171,18,12,ink);r(u-7,173,14,7,glass);
        r(u-1,183,2,3,ink);box(u-15,186,30,5,brick);
      }
      r(u-19,158,38,5,shade);
      glow(u,164,25);
    }
    box(x-73,125,146,22,ink);r(x-70,126,140,2,color);
    if(index===0||index===2){
      for(let j=0;j<16;j++){
        const u=x-72+j*9;
        box(u,147,10,10,j%2?color:ivory);
        r(u+1,157,8,2,j%2?color:ivory);
      }
    }else box(x-73,146,146,7,color);
    garden(x-67,201);garden(x+67,201);
    if(i<2){
      const u=x+82;
      box(u-5,188,11,14,slate);
      box(u-2,152,5,40,slate);
      box(u-6,143,13,15,steel);
      r(u-4,145,9,10,night?'#fff4bf':ivory);
      box(u-8,140,17,5,slate);
      box(u-4,137,9,4,slate);
      glow(u,150,29);
    }
  }
  c.restore();
}

export function animateDistrict60(c:Canvas,index:number,t:number,night:boolean,signs:string[],celebrate:boolean){
  const {r,box,glow}=brush(c,night);
  c.font='bold 11px sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(const [i,x] of centres.entries()){
    const color=accents[index][i];
    const name=signs[i]?.trim()||names[index][i];
    const title=Array.from(name).slice(0,64);
    const clipped=c.measureText(name).width>127;
    if(clipped)while(title.length&&c.measureText(title.join('')+'…').width>127)title.pop();
    c.fillStyle=signs[i]?'#fffad6':color;
    c.fillText(clipped?title.join('')+'…':name,x,137);
    // Alternating marquee bulbs and live monitor activity.
    for(let k=-6;k<=6;k++){
      const on=(Math.floor(t*2)+k)%3===0;
      r(x+k*11,144,2,1,on?gold:color);
    }
    for(const d of [-42,42]){
      const u=x+d;
      if(index===1||index===3||index===5){
        for(let j=0;j<5;j++){
          const h=2+Math.round((1+Math.sin(t*2+j+i))*2);
          r(u-7+3*j,180-h,2,h,color);
        }
      }else if(index===4){
        const lit=Math.sin(t*4+i+d)>0;
        box(u-4,153,8,5,lit?gold:'#a83d33');
        if(lit)glow(u,155,11);
      }else{
        const glint=Math.floor(((t*.15+i*.3+d+44)%1)*110)-52;
        if(glint>-12&&glint<18)for(let k=0;k<5;k++)r(u+glint-k,163+2*k,2,2,shine);
      }
    }
    // A shopkeeper passes behind the entry glass.
    const shift=(t*.094+i*.41+index*.27)%1;
    if(shift<.4){
      const u=x-11+Math.round(shift*55);
      r(u-2,177,2,12,ink);r(u+1,177,2,12,ink);
      r(u-4,174,8,9,color);r(u-3,169,6,6,'#eeb88d');
      r(u-4,167,8,4,ink);r(u+1,172,1,1,ink);
      r(x-1,165,2,27,ink);
    }
    if(celebrate){
      for(let j=0;j<26;j++){
        const p=(t*.53+j*.618)%1;
        const u=x+(j*53%124)-62+Math.sin(t*4+j)*6;
        r(u,48+144*p,j%2?2:3,3,accents[(index+j)%6][j%3]);
      }
    }
  }
  c.restore();
}

export {paintProgress70,type Plot70} from './construction70';
