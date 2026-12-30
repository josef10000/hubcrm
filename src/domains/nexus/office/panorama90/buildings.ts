import {marquee} from './marquee';
import type {Pane} from './dayLife';
import {shops} from '../urbanHours';

// Lot-local coordinates. The two street faces use the same slant as the roads.
const types:Record<string,[string,string,string,number,number,number,number?]>={
  office:['','#baceda','#257998',6,22,6],
  bank:['BANCO','#eacaa0','#267b77',9,17,2],
  cafe:['CAFÉ','#ffd397','#269e8a',shops.cafe.start,shops.cafe.end,1],
  restaurant:['BISTRÔ','#f2ad76','#bd403e',shops.restaurant.start,shops.restaurant.end,1],
  market:['FEIRA','#e7d2a8','#5c994c',shops.grocery.start,shops.grocery.end,1],
  mall:['LOJAS','#d8d6cd','#ee7952',shops.store.start,shops.store.end,2],
  tech:['TEC','#448aaf','#25d7e2',0,24,4],
  server:['DATA','#496286','#72d8fd',0,24,3],
  lab:['LAB','#c7e2e1','#4ca6bd',7,22,3],
  cinema:['CINEMA','#973c57','#ff984e',12,24,2],
  library:['LIVROS','#cd8960','#206260',shops.books.start,shops.books.end,2],
  museum:['MUSEU','#efd6ae','#a85047',9,19,2],
  gym:['GYM','#586481','#c0e963',5,24,2],
  arcade:['ARCADE','#66418b','#fb59ab',10,24,2],
  bowling:['BOLICHE','#4995ae','#ef5269',10,24,1],
  station:['METRÔ','#adbdbb','#3276bc',4,24,1],
  garage:['P','#99a3ad','#fcb44f',0,24,2],
  warehouse:['DOCAS','#94b7ba','#ea8642',6,23,1],
  factory:['USINA','#bb745f','#f3b74e',0,24,2],
  hotel:['HOTEL','#f9cab0','#b8435c',0,24,6],
  school:['ESCOLA','#eab35d','#478490',7,19,2],
  studio:['SOM','#987abe','#e7738e',8,22,3],
  theater:['TEATRO','#f0b27c','#b73851',13,24,2],
  hospital:['','#e7eeef','#d74456',0,24,4],
};

const mix=(a:string,b:string,t:number)=>{
  const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
  const channel=(n:number)=>Math.round(((x>>n)&255)*(1-t)+((y>>n)&255)*t);
  return 'rgb('+channel(16)+','+channel(8)+','+channel(0)+')';
};

export function building(c:CanvasRenderingContext2D,kind:string,seed:number,night:number,hour:number,level:number,windows?:Pane[]){
  const [name,base,accent,start,end,stories]=types[kind]??types.office;
  const live=hour>=start&&hour<end;
  const index=Math.abs(Math.trunc(seed));
  const family=(...names:string[])=>names.includes(kind);
  const food=family('restaurant','cafe','market'),classical=family('bank','museum','theater');
  const depot=family('warehouse','station','factory','garage'),club=family('arcade','bowling','cinema');
  const tower=family('hotel','office','tech','hospital');
  const floors=stories+(tower?index%2+Math.floor(Math.min(6,level)/4):0);
  const w=tower?26:food?28:34,d=tower?24:food?22:29;
  const step=14,h=23+(floors-1)*step+(depot||club||food?6:0);
  const shade=(color:string,n=0)=>mix(color,'#132044',n+(1-n)*night*.64);
  const wall=shade(base),side=shade(base,.36),trim=shade(base,.17);
  const edge=shade('#233452'),stone=shade('#f9ecce'),dark=shade('#263345',.23);
  const bright=live?mix(accent,'#fff2ac',night*.3):shade(accent,.08);
  const light=live?'#fff5c0':shade('#c3d2dd',.35);
  const roof=shade('#879fb1');
  const rect=(x:number,y:number,a:number,b:number,color:string)=>{
    c.fillStyle=color;c.fillRect(x,y,a,b);
  };
  type Point=[number,number];
  const p=(x:number,y:number,z:number):Point=>[x-y,(x+y)*.51-z];
  const poly=(color:string,...points:Point[])=>{
    c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();c.fill();
  };
  const top=(x:number,y:number,z:number,a:number,b:number,color:string)=>{
    poly(color,p(x,y,z),p(x+a,y,z),p(x+a,y+b,z),p(x,y+b,z));
  };
  const block=(x:number,y:number,z:number,a:number,b:number,height:number,front:string,right:string,cap:string)=>{
    const m=x+a,n=y+b,k=z+height;
    poly(front,p(x,n,z),p(m,n,z),p(m,n,k),p(x,n,k));
    poly(right,p(m,n,z),p(m,y,z),p(m,y,k),p(m,n,k));
    top(x,y,k,a,b,cap);
  };
  // Local facade coordinates run from the left edge of a wall to the right.
  const face=(right:boolean,x:number,y:number,z:number,draw:()=>void)=>{
    c.save();c.translate(...p(x,y,z));c.transform(1,right?-.51:.51,0,1,0,0);draw();c.restore();
  };
  const text=(value:string,x:number,y:number,size:number,width:number,color:string)=>{
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
    c.font='900 '+size+'px sans-serif';c.fillText(value,x,y,width);
  };
  const slab=(z:number,r:number,color:string)=>{
    block(-w-r,-d-r,z,2*(w+r),2*(d+r),2,trim,side,color);
  };

  c.save();
  // Back-cast mass and fine contact shadow within the paved lot.
  poly('#12203840',p(-w-9,-d,0),p(w-9,-d-8,0),p(w,d,0),p(-w-8,d,0));
  top(-w-2,-d-2,0,2*w+5,2*d+5,'#12203863');
  block(-w,-d,0,2*w,2*d,h,wall,side,roof);
  slab(0,1,edge);
  const frontHeight=h-(floors-1)*step;
  for(const right of [false,true]){
    const len=right?2*d:2*w;
    face(right,right?w:-w,d,0,()=>{
      rect(0,-h,1,h,trim);rect(len-2,-h,2,h,edge);
      const count=right?4:5;
      for(let row=0;row<floors;row++){
        const height=row===0?frontHeight-9:step-4;
        const y=row===0?-height-2:-frontHeight-step*row+2;
        const glass=family('office','tech','mall','lab');
        const gap=glass?1:3;
        const span=(len-4)/count;
        if(kind==='garage'||(row===0&&depot&&kind!=='station')){
          for(let i=0;i<3;i++){
            const x=3+i*(len-4)/3,a=(len-4)/3-3;
            rect(x,y,a,height,edge);rect(x+1,y+1,a-2,height-1,dark);
            for(let k=2;k<height*(live?.36:1);k+=2)rect(x+1,y+k,a-2,1,roof);
            if(live){
              rect(x+1,y+1,a-2,1,light);
              rect(x+3,y+height-5,a-5,4,[bright,stone,shade('#4c80a0')][i]);
              rect(x+4,y+height-4,a-7,2,edge);
            }
          }
          continue;
        }
        for(let i=0;i<count;i++){
          const x=2+i*span+gap/2,a=span-gap;
          if(windows && tower && row===2 && i===1 && right===Boolean(seed%2) && live){
            const [px,py]=p(right?w:-w,d,0);
            windows.push({x:px+x+1,y:py+(right?-.51:.51)*(x+1)+y+2,right,width:a-2,seed});
          }
          const code=(row*17+i*3+index*7+Number(right)*5)%13;
          const lit=live&&(row===0||code<8);
          const tint=lit?(code%3?'#ffca76':'#fff1ca'):'#28344e';
          const pane=mix(right?'#326082':glass?'#4195ba':'#59869d',tint,night);
          rect(x,y,a,height,edge);
          rect(x+1,y+1,a-2,height-2,pane);
          rect(x+1,y+1,a-2,1,lit?light:'#bdd9de84');
          if(glass||row===0){
            poly('#ffffff38',[x+1,y+2],[x+a-1,y+2],[x+1,y+height-3]);
            rect(x+a/2,y+1,1,height-2,edge);
          }
          if(live && row===0 && i===1 && !right && (food||family('mall','library'))){
            // Counter, attendant, apron and cap behind the shop window.
            rect(x+1,-5,a-2,3,bright);
            rect(x+a/2-2,-10,4,5,stone);
            rect(x+a/2-1,-9,2,4,bright);
            rect(x+a/2-1.5,-13,3,3,'#e6a16d');
            rect(x+a/2-2,-14,5,2,bright);
          }
          if(row===0&&i===2&&!right){
            rect(x-1,y-1,a+2,height+3,edge);
            rect(x+1,y+1,a-2,height,live?dark:trim);
            if(live)rect(x+2,y+1,a-4,3,light);
            else for(let j=2;j<height;j+=2)rect(x+1,y+j,a-2,1,side);
          }
          if(kind==='hotel'&&row>0){
            rect(x-1,y+height-2,a+2,3,stone);rect(x,y+height-3,a,1,edge);
          }
        }
        rect(1,y+height,len-2,1,side);
      }
      rect(0,-frontHeight,len,2,trim);
      rect(0,-h,len,2,'#100e243b');
      if(kind==='server'){
        for(let i=3;i<len-3;i+=5)rect(i,-h,2,h-2,side);
        for(let i=0;i<4;i++)rect(4,-h+4+i*4,6,2,bright);
      }
    });
  }
  // Pitched ridges, upper machinery and setbacks vary silhouettes.
  slab(h,2,stone);
  top(-w,-d,h+2,w*2,d*2,roof);
  if(food||classical||family('school','library','warehouse','factory')){
    const z=h+3,a=w+3,b=d+3,rise=classical?12:food?16:10;
    const tile=classical?base:depot?'#628393':kind==='cafe'?'#38786c':'#b64e37';
    const ridge=(x:number,y:number)=>p(x,y,z+rise*(1-Math.abs(x)/a));
    poly(shade(tile),ridge(-a,-b),ridge(-a,b),ridge(0,b),ridge(0,-b));
    poly(shade(tile,.3),ridge(0,-b),ridge(0,b),ridge(a,b),ridge(a,-b));
    for(let y=-b;y<b;y+=5)
      poly('#18233b40',ridge(0,y),ridge(a,y),ridge(a,y+1),ridge(0,y+1));
    poly(wall,ridge(-a,b),ridge(a,b),ridge(0,b));
    poly(trim,ridge(-a,b),ridge(a,b),p(a,b,z-2),p(-a,b,z-2));
    if(classical){
      for(let i=0;i<6;i++){
        const x=-w+1+i*(2*w-6)/5;
        block(x,d,1,4,4,h,stone,trim,stone);
        block(x-1,d,1,6,5,3,trim,side,stone);
        block(x-1,d,h-4,6,5,3,stone,trim,stone);
      }
      face(false,-w,d+6,h-3,()=>{
        rect(0,-4,w*2,9,shade(accent));text(name,w,1,7,w*2-6,light);
      });
    }
    if(kind==='factory'){
      for(const x of [-21,-7]){
        for(let i=0;i<6;i++)block(x,-17,h+7+i*7,7,7,7,i%2?stone:bright,i%2?roof:side,edge);
        top(x+1,-16,h+49,5,5,dark);
      }
    }
  }else{
    const z=h+2;
    block(-w+5,-d+6,z,21,15,7,stone,side,trim);
    for(let i=0;i<3;i++)top(-w+7+6*i,-d+8,z+7,4,10,edge);
    if(kind==='hospital'){
      top(-3,-6,z,21,21,stone);top(5,-4,z,5,17,bright);top(-1,2,z,17,5,bright);
    }else if(kind==='tech'||kind==='studio'||kind==='server'){
      const [x,y]=p(9,-9,z);
      rect(x-1,y-23,2,24,edge);
      rect(x-4,y-14,8,2,trim);rect(x-2,y-24,4,3,'#fe5a51');
    }else if(kind==='office'||kind==='hotel'){
      block(-3,-12,z,20,20,9,trim,side,stone);
      block(-1,-10,z+9,16,16,3,trim,side,roof);
    }else{
      for(let i=0;i<4;i++)block(-w+7+i*13,1,z,11,16,2,trim,edge,shade('#34597f'));
    }
  }
  if(!classical&&name){
    const z=club?h-6:food?h+4:frontHeight-3;
    const length=club?2*w-7:Math.min(w*2-6,Math.max(17,name.length*6+8));
    block(-length/2,d,z-6,length,3,11,edge,dark,bright);
    face(false,-length/2,d+3,z,()=>{
      rect(1,-4,length-2,9,kind==='garage'?'#2665ac':shade('#1e3047'));
      text(name,length/2,.8,club?9:8,length-5,live?(club?bright:light):trim);
      if(club&&live)for(let i=2;i<length;i+=4){
        rect(i,-5,2,1,light);rect(i,5,2,1,light);
      }
    });
  }
  if(food||club||kind==='mall'||kind==='hotel'){
    const z=frontHeight-3;
    const n=food?12:8;
    const a=(w*2-4)/n;
    for(let i=0;i<n;i++){
      const x=-w+2+i*a;
      const color=food&&i%2?stone:bright;
      poly(color,p(x,d,z),p(x+a+.4,d,z),p(x+a+.4,d+8,z-3),p(x,d+8,z-3));
      block(x,d+8,z-6,a+.3,1,3,color,side,color);
    }
    if(live&&night>.1)top(-w+3,d,0,w*2-6,10,'#ffc66e40');
  }
  if(kind==='hospital'||kind==='arcade'||kind==='station'||kind==='studio'||kind==='bowling'){
    face(true,w,d-5,h-5,()=>{
      const a=kind==='station'?16:14;
      rect(0,-a,2,a,edge);rect(-3,-a-7,18,16,edge);
      rect(-2,-a-6,16,14,bright);
      if(kind==='hospital'){
        rect(4,-a-5,4,12,stone);rect(0,-a-1,12,4,stone);
      }else text(({station:'M',studio:'♫',arcade:'★',bowling:'●'} as Record<string,string>)[kind],6,1-a,11,14,inkColor());
    });
  }
  function inkColor(){return live?'#ffffdb':edge;}
  // Steps and low shrubs leave the central entry open.
  for(let i=0;i<3;i++)block(-9,d+2*i,0,18,2,3-i,trim,side,stone);
  for(const x of [-w+5,w-8]){
    block(x,d+4,0,6,5,3,shade('#a67659'),side,stone);
    block(x,d+4,3,6,5,5,shade('#47a469'),shade('#287563'),shade('#88ca65'));
  }
  marquee(c,kind,night,seed);
  c.restore();
}
