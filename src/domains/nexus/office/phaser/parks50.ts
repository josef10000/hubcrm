// One cached layer per district. Leave the upper sky and the public sidewalk clear.
export function park50(c:CanvasRenderingContext2D,index:number,key:string,night:boolean) {
  const garden=key==='garden', terrace=key==='terrace';
  const ink='#1a303e', shadow='#12213b52', ivory='#fff0bb';
  const tile=night?'#535d75':'#d8bf9d', lawn=night?'#285662':'#87b96c';
  const wood=night?'#734c50':'#bd714b', brass=night?'#ba7752':'#f3b867';
  const water=night?'#235270':'#42a4af', light=night?'#6796af':'#a9e6cd';
  const canopy=night?['#182841','#174455','#26635e','#5b9279']:['#1c4549','#2e7657','#589e57','#adce67'];
  const blossom=night?['#372f52','#6e4267','#975774','#f39f92']:['#774055','#ba5663','#f38880','#ffcd9c'];
  c.save();
  c.beginPath();
  c.rect(0,35,500,171);c.clip();
  function r(x:number,y:number,w:number,h:number,color:string) {
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function box(x:number,y:number,w:number,h:number,color:string){
    r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,color);
    r(x+1,y+1,w-2,1,'#fff8ca66');r(x+1,y+h-2,w-2,1,shadow);
  }
  function oval(x:number,y:number,w:number,h:number,col:string){
    for(let j=-h;j<=h;j++){
      const d=Math.round(w*Math.sqrt(1-(j/h)**2));
      r(x-d,y+j,2*d+1,1,col);
    }
  }
  function leaves(x:number,y:number,s:number,p=canopy){
    oval(x,y,s,s-2,ink);
    oval(x,y,s-1,s-3,p[0]);
    oval(x-1,y-1,s-2,s-4,p[1]);
    oval(x-2,y-3,s-4,s-6,p[2]);
    for(let i=0;i<s-3;i++){
      r(x-s+3+1.5*i,y-s+5+((i*13+x)%5),3,2,p[3]);
      r(x-s+4+i*2,y+1+(i*3)%5,2,2,p[0]);
    }
  }
  function tree(x:number,y:number,p=canopy){
    oval(x+5,y,20,5,shadow);
    box(x-4,y-32,9,33,wood);
    r(x-2,y-24,2,22,brass);
    for(let i=0;i<12;i++)r(x-i,y-15-i,4,3,ink);
    leaves(x+9,y-39,14,p);leaves(x-10,y-35,15,p);
    leaves(x-2,y-50,16,p);leaves(x+2,y-32,10,p);
  }
  function flowerBed(x:number,y:number,w:number){
    oval(x+w/2,y,w/2+1,4,shadow);
    box(x,y-9,w,10,wood);
    for(let i=9;i<w;i+=12)leaves(x+i,y-12,9);
    for(let i=3;i<w-1;i+=4){
      const v=y-13-(i*3)%7;
      r(x+i-1,v,3,2,i%3?ivory:'#ff8385');r(x+i,v-1,1,3,'#ffc658');
    }
    box(x-1,y-9,w+2,4,brass);
  }
  function lamp(x:number,y:number){
    box(x-3,y-25,7,25,wood);box(x-5,y-37,11,14,night?'#fff0a5':'#ecdca9');
    box(x-7,y-39,15,4,ink);r(x-2,y-41,5,2,ink);
    if(night){
      const glow=c.createRadialGradient(x,y-30,0,x,y-30,30);
      glow.addColorStop(0,'#ffbe618a');glow.addColorStop(1,'#ffa64c00');
      c.fillStyle=glow;c.fillRect(x-30,y-60,60,60);
    }
  }
  function bench(x:number,y:number){
    oval(x+4,y,28,4,shadow);
    for(const dx of [-19,16])r(x+dx,y-21,4,21,ink);
    for(const dy of [-22,-16,-9])box(x-23,y+dy,46,6,wood);
  }

  r(0,61,500,145,lawn);
  for(let x=0;x<500;x+=25){
    const y=37+((index*7+x*13)%25);
    if(terrace||index%3===0){
      box(x,y,26,48,night?'#283c56':'#718e9a');
      for(let j=0;j<4;j++)for(let i=0;i<3;i++)
        r(x+4+i*7,y+5+j*8,4,5,night&&(x+i+j)%4===1?'#ffc772':'#344d62');
    } else leaves(x,y+15,22);
  }
  for(let i=0;i<265;i++){
    const x=(i*137)%500, y=72+(i*53)%129;
    r(x,y,3,1,canopy[2]);r(x+2,y-1,1,1,canopy[3]);
  }
  if(garden){
    // Lily pond under a climbing rose pergola.
    oval(250,93,134,33,canopy[0]);oval(250,93,131,30,water);
    for(let i=0;i<42;i++)r(155+i*37%186,77+i*7%33,5+i%8,1,light);
    for(const x of [151,187,299,324]){
      oval(x,90+x%19,9,3,canopy[2]);r(x-2,86+x%19,4,4,'#ffadd4');
    }
    for(const x of [114,199,301,386])tree(x,87,blossom);
    for(const x of [213,279]){
      box(x,56,8,74,wood);
      for(let i=0;i<7;i++)r(x+i%2*5,61+i*7,4,6,canopy[1]);
    }
    for(let i=0;i<12;i++)box(211+i*7,44,4,16,wood);
    box(205,51,90,7,wood);
    for(let i=0;i<7;i++)leaves(211+i*13,51,9,i%2?canopy:blossom);
    for(let y=86;y<134;y+=6)box(221,y,58,7,wood);
    r(223,134,54,72,tile);r(105,146,290,25,tile);
    for(const x of [167,333]){
      bench(x,143);lamp(x<250?129:371,143);
      flowerBed(x-43,194,86);
    }
  }
  if(terrace){
    for(let y=86;y<206;y+=6){
      r(90,y,320,6,wood);r(90,y,320,1,shadow);
      for(let k=0;k<5;k++)r(97+k*70+y%23,y,1,6,shadow);
    }
    for(let x=92;x<410;x+=13)box(x,66,4,30,wood);
    box(90,65,320,6,brass);
    for(const x of [167,333]){
      flowerBed(x-47,105,94);bench(x,148);
      oval(x+3,135,26,5,shadow);box(x-4,114,8,21,ink);
      oval(x,115,23,8,ink);oval(x,113,22,7,tile);
      box(x-2,72,5,41,wood);
      for(let i=0;i<7;i++){
        const w=36-i*5;
        r(x-w,79-i*3,2*w,4,ink);
        r(x-w+1,79-i*3,2*w-2,3,night?'#96495f':'#e66d57');
        for(const dx of [-.65,.25])r(x+dx*w,79-i*3,Math.floor(w*.39),3,ivory);
      }
      for(const dx of [-28,24])box(x+dx,79,6,4,ivory);
      box(x+10,106,6,7,ivory);box(x-14,108,8,5,ivory);
    }
    for(const x of [105,216,284,395])lamp(x,100);
    for(const x of [102,324])flowerBed(x,194,74);
  }
  for(let side=0;side<2;side++){
    c.save();if(side){c.translate(500,0);c.scale(-1,1);}
    const style=(index+side)%3;
    r(32,90,33,116,tile);
    for(let y=91;y<205;y+=7){
      r(32,y,33,1,shadow);r(39+y%13,y,1,7,shadow);
    }
    tree(22,105,style===2?blossom:canopy);tree(72,98);
    if(style===0){
      r(0,125,90,25,water);
      for(let i=0;i<16;i++)r(i*7%84,127+i*9%21,6,1,light);
      for(let i=0;i<8;i++)box(28,118+i*5,41,6,wood);
      for(const x of [27,65]){
        box(x,113,5,42,brass);for(const y of [114,134,154])box(x-1,y,7,6,wood);
      }
    }else{
      for(let i=0;i<5;i++)box(30,108+i*5,37,6,tile);
      leaves(13,137,13);leaves(79,132,12,blossom);
    }
    tree(17,181,style===1?blossom:canopy);lamp(73,177);
    flowerBed(3,200,26);flowerBed(65,201,23);
    c.restore();
  }
  c.restore();
}
