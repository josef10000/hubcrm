type Pen = CanvasRenderingContext2D;
const {sin,cos,PI,round}=Math;
const ink='#263041',cream='#fff0c9',gold='#ffc255',red='#df5747',blue='#327a91',grass='#89b65a';
const shade='#14223746';
const water=new Set(['zen','pool','lake','beach','plaza']);

function pens(c:Pen,night:number) {
  const colors=new Map<string,string>();
  function tone(color:string) {
    if(!night||color.length!==7)return color;
    const known=colors.get(color);
    if(known)return known;
    const n=parseInt(color.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;
    const result='rgb('+round(r*(1-night*.69)+night*4)+','+round(g*(1-night*.59)+night*6)+','+round(b*(1-night*.38)+night*24)+')';
    colors.set(color,result);
    return result;
  }
  function r(x:number,y:number,w:number,h:number,color:string,lit=false){
    c.fillStyle=lit?color:tone(color);
    c.fillRect(round(x),round(y),w,h);
  }
  function oval(x:number,y:number,w:number,h:number,color:string,lit=false){
    for(let i=-h;i<=h;i++){
      const a=round(w*Math.sqrt(1-(i/(h+.3))**2));
      r(x-a,y+i,a*2+1,1,color,lit);
    }
  }
  function line(x:number,y:number,X:number,Y:number,color:string,width=1){
    const steps=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
    for(let i=0;i<=steps;i++)r(x+(X-x)*i/steps,y+(Y-y)*i/steps,width,width,color);
  }
  // Ground coordinates in the two 1:2 axes. Drawing columns keeps pixel edges crisp.
  function box(u:number,v:number,w:number,d:number,h:number,top:string,left=top,right=top,z=0){
    for(let x=-d;x<w;x++){
      const a=Math.ceil(Math.abs(x)*.51);
      const b=Math.ceil(Math.min(2*w-x,2*d+x)*.51);
      const y=round((u+v)*.51)-h-z;
      if(h)r(u-v+x,y+b,1,h,x<w-d?left:right);
      if(b>a)r(u-v+x,y+a,1,b-a,top);
    }
  }
  return {r,oval,line,box};
}

export function park(c:Pen,kind:string,seed:number,night:number){
  const {r,oval,line,box}=pens(c,night);
  let state=seed|0;
  const rand=(limit:number)=>((state=(Math.imul(state,1664525)+1013904223)>>>0)%limit);
  const month=(new Date(Date.now()-10800000).getUTCMonth()+1);
  const foliage=month>=3&&month<=5?['#583539','#a95033','#d37a39','#f3ae4d']:month>=6&&month<=8?['#213f4d','#38605f','#629078','#98b393']:month>=9&&month<=11?['#154849','#25865e','#68bb66','#c1db66']:['#154649','#277156','#53a462','#96c761'];
  function tree(x:number,y:number,pink=false,size=10){
    oval(x+4,y,size+1,4,shade);
    r(x-2,y-15,5,16,'#523839');r(x-1,y-14,2,14,'#b4774f');
    const p=pink?['#753453','#b75272','#e48199','#ffc1ae']:foliage;
    for(const [dx,dy,k] of [[-5,-13,.69],[5,-14,.78],[0,-20,1]]){
      const w=round(size*k);
      oval(x+dx,y+dy,w,w,p[0]);oval(x+dx,y+dy-2,w-1,w-2,p[1]);
      oval(x+dx-2,y+dy-4,w-3,w-3,p[2]);
      for(let i=0;i<5;i++)r(x+dx-rand(w)+1,y+dy-rand(w)-1,3,2,p[3]);
    }
  }
  function flowers(u:number,v:number,color:string){
    box(u,v,18,8,3,'#377344','#944931','#743f39');
    for(let i=0;i<17;i++){
      const a=u+rand(17),b=v+rand(7);
      r(a-b,(a+b)*.51-5,2,2,i%4?color:cream);
    }
  }
  function lamp(x:number,y:number){
    oval(x,y,3,1,ink);r(x-1,y-14,2,14,ink);
    if(night>.2)for(const w of [10,6])oval(x,y-14,w,w,'#ffbf5424');
    r(x-2,y-16,5,4,ink);r(x-1,y-15,3,3,night>.2?'#fff4b6':cream,true);
  }
  function umbrella(x:number,y:number,color:string){
    oval(x+4,y,8,3,shade);r(x,y-10,1,11,ink);
    oval(x,y-10,8,4,color);oval(x,y-11,4,3,cream);r(x,y-15,1,3,ink);
  }
  function van(x:number,y:number,color:string,truck=false){
    const u=(y+x)/2,v=(y-x)/2,w=truck?24:14,d=truck?12:8,h=truck?11:5;
    oval(x+2,y*.51+2,w,5,shade);
    box(u-w/2,v-d/2,w,d,h,color,'#384151','#233447');
    box(u-w/2,v-d/2,w-4,d,h,cream,color,blue,3);
    box(u+w/2-6,v-d/2,6,d,4,color,red,blue,3);
    for(const dx of [-w/2+2,w/2-3])oval(x+dx-d/2,y*.51+(dx+d/2)*.51,2,2,ink);
    if(truck){
      for(let i=0;i<7;i++){
        const px=x-w/2-d/2+i*2,py=(y-w/2+d/2+i*2)*.51;
        r(px,py-12,2,4,i%2?cream:color);
        r(px,py-8,2,4,'#553239');r(px,py-5,2,1,gold,true);
      }
    }
  }
  box(-39,-39,78,78,3,'#c4baa1','#867f75','#6b7072',-3);
  box(-38,-38,76,76,0,grass);
  for(let i=0;i<130;i++){
    const u=rand(73)-36,v=rand(73)-36;
    r(u-v,(u+v)*.51,2,1,i%2?'#a6c76b':'#649c55');
  }
  switch(kind){
    case 'garden':
    case 'park':{
      box(-4,-38,8,76,0,'#edd29a');box(-38,-4,76,8,0,'#edd29a');
      tree(0,-19,kind==='garden',13);tree(-36,-4);tree(37,-4,kind==='garden');
      oval(0,0,13,7,'#e9c184');oval(0,0,10,5,'#f9e6af');
      for(const [u,v] of [[-32,10],[11,-30],[10,11],[10,22]])flowers(u,v,kind==='garden'?'#fb819b':gold);
      for(const x of [-22,22])lamp(x,12);
      break;
    }
    case 'zen':
    case 'lake':{
      tree(0,-21,kind==='zen');tree(-27,-10);tree(26,-9,kind==='zen');
      for(const [x,y,w,h] of [[-17,1,28,12],[15,-1,30,14],[0,10,19,9]]){
        oval(x,y,w+2,h+2,'#587958');oval(x,y,w+1,h+1,'#e8cb83');
      }
      for(const [x,y,w,h] of [[-17,1,28,12],[15,-1,30,14],[0,10,19,9]]){
        oval(x,y,w,h,'#40bcbb');oval(x,y-2,w-4,h-3,'#2189a0');
      }
      for(let i=0;i<16;i++)r(rand(61)-30,rand(12)-6,rand(6)+2,1,'#88d9ca');
      if(kind==='zen'){
        for(let i=-20;i<=22;i++){
          const rise=round(8*cos(i/15));
          r(-7,i-rise,14,1,i%3?'#a84133':'#e88349');
          for(const dx of [-8,7]){
            if(i%5===0)r(dx,i-rise-5,2,7,'#78293a');
            r(dx,i-rise-6,2,1,'#e95338');
          }
        }
      }else{
        for(let i=0;i<9;i++)r(-8,15+i,16,1,i%2?'#ca864e':'#995c40');
        for(const x of [-8,7])r(x,11,2,8,ink);
      }
      tree(-44,5,kind==='zen',8);tree(38,7,false,8);
      break;
    }
    case 'beach':{
      box(-38,-38,76,76,0,'#ffdb92');
      box(-38,-38,76,34,0,'#a7ece0');box(-38,-38,76,31,0,'#39bfcb');
      box(-38,-38,76,18,0,'#238aae');
      for(let i=0;i<27;i++){
        const u=rand(68)-35,v=rand(22)-32;
        r(u-v,(u+v)*.51,rand(6)+1,1,'#cdf9e6');
      }
      for(const x of [-38,28]){
        const y=x<0?5:20;
        line(x-4,y-23,x,y,'#876047',3);
        for(let i=0;i<7;i++)for(let j=0;j<15;j++)
          r(x-5+cos(i)*j,y-24+sin(i)*j*.6+j*j*.04,4,3,i%2?'#268655':'#639f43');
      }
      umbrella(-12,9,red);umbrella(5,18,blue);
      break;
    }
    case 'pool':{
      box(-36,-36,72,72,0,cream);
      box(-32,-22,60,44,0,blue);box(-31,-21,58,42,0,'#39c7d8');
      for(let j=-14;j<=14;j+=7)
        for(let i=-29;i<27;i+=3)r(i-j,(i+j)*.51,2,1,i%2?cream:red);
      for(let i=-25;i<32;i+=15){
        box(i,-32,8,6,2,'#4ba6be',blue,ink);
        umbrella(i+32,(i-29)*.51,red);
      }
      lamp(-30,17);lamp(36,14);
      break;
    }
    case 'sport':{
      box(-35,-27,70,54,0,cream);box(-34,-26,68,52,0,'#4c9a7a');
      for(let u=-34;u<34;u+=14)box(u,-26,7,52,0,'#55a987');
      oval(0,0,11,6,cream);oval(0,0,9,5,'#4c9a7a');box(0,-26,1,52,0,cream);
      for(const u of [-34,34]){
        for(const v of [-9,9])r(u-v,(u+v)*.51-8,2,8,cream);
        line(u+9,(u-9)*.51-8,u-9,(u+9)*.51-8,cream,2);
      }
      for(const x of [-58,58])lamp(x,0);
      break;
    }
    case 'track':{
      for(const [w,col] of [[49,cream],[48,'#b65640'],[44,cream],[43,'#c96040'],[39,cream],[38,grass]] as const)
        oval(0,0,w,round(w*.51),col);
      for(const x of [-25,25])lamp(x,17);
      for(let j=0;j<3;j++)box(-29+j*4,-35+j*4,23,4,8-j*2,cream,blue,ink);
      break;
    }
    case 'plaza':{
      box(-38,-38,76,76,0,'#d9c5ad');
      for(let i=-30;i<=30;i+=10){
        box(i,-38,1,76,0,'#b6a898');box(-38,i,76,1,0,'#ead8bf');
      }
      tree(-29,-12);tree(29,-12);
      for(const [w,col] of [[27,'#776567'],[25,cream],[21,'#26a6bf']] as const)
        oval(0,0,w,round(w/2),col);
      r(-3,-15,6,15,cream);oval(0,-13,10,4,cream);oval(0,-14,8,3,'#6dd7db');
      lamp(-35,10);lamp(35,10);
      break;
    }
    case 'lookout':
    case 'observatory':{
      tree(-40,0);tree(40,0);
      for(let i=0;i<4;i++)box(-28+i*2,-28+i*2,56-i*4,56-i*4,4,'#929e91','#727f75','#455659',i*4);
      for(let i=0;i<6;i++)box(14+i*3,-6,4,12,16-2*i,cream,'#886a64','#725754');
      if(kind==='observatory'){
        box(-16,-16,32,32,14,'#dee7ec','#7391a2','#485376',16);
        oval(0,-30,24,12,ink);
        for(let i=0;i<22;i++){
          const a=round(Math.sqrt(484-i*i));
          oval(0,-31-i,a,round(a/2),i<4?'#708596':'#c5d7db');
        }
        for(let i=0;i<21;i++)r(i*.4-4,-54+i,7,2,ink);
        line(5,-44,19,-56,'#485378',5);oval(21,-54,4,4,cream);oval(21,-54,3,3,blue);
      }else{
        for(const x of [-13,13])line(x,-17,x*.4,-54,ink,4);
        box(-13,-13,26,26,6,'#a2724c','#704e43','#453846',48);
        box(-11,-11,22,22,9,cream,'#5096a9','#315570',54);
        box(-14,-14,28,28,3,red,'#b63346','#70263c',63);
        r(0,-82,1,17,ink);r(1,-82,10,5,red);
      }
      break;
    }
    case 'parking':{
      box(-37,-37,74,74,0,'#535866');
      for(const v of [-24,23]){
        for(let i=-30;i<=30;i+=12){
          box(i,v-9,1,18,0,cream);
          if(i<30&&!(i===6&&v===23)&&rand(4))van(i+6-v,i+6+v,[cream,red,blue,gold][rand(4)]);
        }
      }
      lamp(0,-32);lamp(0,31);
      break;
    }
    case 'trucks':{
      box(-34,-34,68,68,0,'#d3ad79');
      van(0,-46,red,true);van(30,-13,'#38ad92',true);van(-28,-15,gold,true);
      umbrella(0,12,red);umbrella(-17,14,blue);umbrella(17,14,gold);
      break;
    }
    case 'openCinema':{
      tree(-40,-3);tree(40,-3);
      for(const x of [-24,24])r(x,-47,3,40,ink);
      r(-31,-49,62,35,ink);r(-29,-47,58,31,'#4083b1',true);
      oval(8,-34,7,7,'#ffebad',true);
      for(let x=-29;x<29;x++){
        const h=round(7+sin(x/7)*4);
        r(x,-16-h,1,h,'#253756',true);
      }
      for(let j=0;j<3;j++)for(let i=0;i<6;i++)
        r(-30+i*11+(i>2?5:0),j*7+4,7,4,red);
      break;
    }
    case 'pets':{
      tree(-36,2);tree(36,2);
      for(const x of [-23,23]){
        oval(x,0,13,6,'#b6cf66');
        for(const i of [-6,6])r(x+i,-9,2,13,cream);
        r(x-6,-6,14,2,red);
      }
      for(let i=0;i<7;i++)box(-26+i*7,26,2,3,6,cream,'#aa7458','#896348');
      break;
    }
  }
}

export function parkingPosition(t:number) {
  const distance = Math.abs(t % 32 - 16);
  const turn = Math.max(0, Math.min(1, (distance - 6) / 4));
  const approach = Math.max(0, Math.min(1, (distance - 10) / 5));
  return {u:12+34*approach,v:23*(1-turn),parked:distance<=6};
}

export function parkLive(c:Pen,kind:string,t:number,night:number){
  if(kind==='parking'){
    // Reserve the same bay in the static layer, drive in, park and reverse out.
    const {u,v,parked}=parkingPosition(t);
    const {box,oval,r}=pens(c,night);
    oval(u-v,(u+v)*.51+2,10,4,shade);
    box(u-4,v-7,8,14,4,cream,red,red);
    box(u-4,v-4,8,9,4,red,blue,blue,3);
    if(!parked)for(const offset of [-3,2])r(u-v-7+offset,(u+v+7+offset)*.51-3,2,2,t%32>16?'#ff5631':'#fff4c2',true);
  }
  if(water.has(kind))for(let i=0;i<4;i++){
    c.fillStyle='#dcffff90';
    c.fillRect(round(12*cos(t+i*PI/2)),round(6*sin(t+i*1.6)),4,1);
  }
  if(kind==='pets'||kind==='track'||kind==='sport'){
    const x=round(15*sin(t)),d=cos(t)>0?1:-1;
    c.fillStyle=kind==='pets'?'#ad612a':'#fff3a1';
    c.fillRect(x,1,6,3);c.fillRect(x+(d>0?5:-2),-2,3,4);
  }
}
