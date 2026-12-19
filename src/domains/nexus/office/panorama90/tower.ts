type Ctx=CanvasRenderingContext2D;
const slope=.51;
const height=(level:number)=>123+9*Math.max(0,Math.min(6,Math.floor(level)));
const sides=[-1,1];

function rect(c:Ctx,x:number,y:number,w:number,h:number,color:string){
  c.fillStyle=color;
  c.fillRect(x,y,w,h);
}

function diamond(c:Ctx,x:number,y:number,r:number,color:string){
  c.fillStyle=color;c.beginPath();
  c.moveTo(x-r,y);c.lineTo(x,y-r*slope);c.lineTo(x+r,y);c.lineTo(x,y+r*slope);c.fill();
}

// X runs left-to-right on both façades, so the lettering and logo are never mirrored.
function wall(c:Ctx,r:number,side:number){
  c.translate(side<0?-r:0,side<0?0:r*slope);
  c.transform(1,-side*slope,0,1,0,0);
}

function crown(c:Ctx,x:number,y:number,dark:boolean){
  diamond(c,x,y,8,'#112a4159');
  rect(c,x-1,y-9,2,10,'#684335');
  for(const [dx,dy] of [[0,-9],[-3,-6],[3,-7],[0,-5]]){
    rect(c,x+dx-3,y+dy-4,6,6,dark?'#12364b':'#17605c');
    rect(c,x+dx-3,y+dy-5,5,5,dark?'#23615e':'#3d9263');
    rect(c,x+dx-3,y+dy-5,3,2,dark?'#54a672':'#a1d875');
  }
}

export function tower(c:Ctx,night:number,level:number,working:number,celebrate:boolean,logo?:HTMLImageElement){
  const top=height(level),dark=night>.48;
  const rim=dark?'#769cc1':'#e6f8f5';
  const edge=dark?'#324660':'#5990a3';
  const neon=celebrate?'#ffcc54':'#67fff4';
  const ink='#122740';
  c.save();
  diamond(c,0,1,78,edge);diamond(c,0,-1,78,dark?'#455878':'#b1c6cd');
  diamond(c,0,-1,71,dark?'#293753':'#8399af');
  diamond(c,0,2,64,'#152a4599');
  for(const sign of sides){
    crown(c,sign*62,-1,dark);
    crown(c,sign*48,9,dark);
  }
  // Raised plaza, arcade and two-storey atrium.
  for(const side of sides){
    c.save();wall(c,55,side);
    rect(c,0,-22,55,22,ink);
    for(let i=0;i<6;i++){
      const x=2+i*9;
      rect(c,x,-19,7,15,dark?'#ffb45d':side<0?'#83c4cc':'#377494');
      rect(c,x,-18,6,4,'#fff3b9');
      rect(c,x,-10,7,6,'#20365988');
      rect(c,x-1,-19,1,17,edge);
    }
    if(side===1){
      rect(c,16,-14,23,15,ink);
      for(const x of [18,28])rect(c,x,-12,9,12,'#ffe8a7');
      rect(c,13,-16,29,4,'#285574');
      rect(c,13,-16,29,1,neon);
      for(let i=0;i<3;i++)rect(c,15+i*2,i*2,26+i*2,2,i===1?edge:rim);
    }else{
      for(let i=0;i<4;i++)rect(c,6+i*13,-22,3,21,rim);
    }
    rect(c,0,-24,55,4,side<0?rim:edge);
    c.restore();
  }
  diamond(c,0,-24,55,dark?'#283f52':'#529399');
  for(const side of sides){
    for(let i=0;i<4;i++){
      const u=8+10*i;
      diamond(c,side*u,-24+(50-u)*slope,5,dark?'#388065':'#88c668');
    }
  }
  // Staggered glass panels, shadow gaps, and an illuminated crown.
  for(const side of sides){
    c.save();wall(c,42,side);
    rect(c,0,-top,42,top-24,ink);
    for(let row=0;row<(top-51)/9;row++){
      const y=-33-row*9;
      rect(c,0,y,42,1,side===1?edge:rim);
      for(let col=0;col<6;col++){
        const x=2+col*6.5;
        const seed=(col*29+row*17+side*31+121)%43;
        const lit=seed<Math.min(26,3+working*2.5);
        const pane=dark?(side<0?'#215383':'#153359'):(side<0?'#4eabbb':'#226388');
        rect(c,x,y+1,5.6,7,lit?(dark?'#ffbd72':'#c5f5e7'):pane);
        rect(c,x,y+1,5.6,2,lit?'#fff2c9':'#b7f5ff60');
        rect(c,x,y+6,2+seed%3,2,'#182c495c');
      }
      for(const x of [0,40])rect(c,x,y,2,9,side===1?edge:rim);
      if(row===4)rect(c,0,y-1,42,2,neon);
    }
    for(let i=0;i<top-51;i+=2){
      const x=((i*.37+22)%48);
      if(x<35)rect(c,x,-top+25+i,6,2,'#defcff26');
    }
    const band=-top+3;
    rect(c,0,band,42,21,'#13233b');
    rect(c,0,band+21,42,2,neon);
    rect(c,0,band,42,1,edge);
    if(side<0){
      c.fillStyle='#edffff';c.font='900 12px sans-serif';c.textAlign='center';
      c.fillText('HUB',21,band+12,34);
      c.font='bold 7px sans-serif';c.fillStyle=neon;c.fillText('SYMPLES',21,band+19,37);
    }else{
      c.shadowColor=neon;c.shadowBlur=dark?5:2;
      if(logo?.complete&&logo.naturalWidth)c.drawImage(logo,11,band+1,20,20);
      else for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        c.strokeStyle=['#008ed0','#007799','#09c8ad','#ffc242','#ff4a13','#ff6113','#ff9813','#83be5a'][i];
        c.lineWidth=2.6;c.lineCap='round';c.beginPath();
        c.moveTo(21+4*Math.cos(a),band+11+4*Math.sin(a));c.lineTo(21+8*Math.cos(a),band+11+8*Math.sin(a));c.stroke();
      }
    }
    c.restore();
  }
  // Rooftop planters, landing beacons and a radio mast.
  diamond(c,0,-top+2,46,ink);diamond(c,0,-top,46,rim);
  diamond(c,0,-top,42,dark?'#243855':'#437588');
  c.translate(0,-top);
  rect(c,14,-30,2,22,ink);rect(c,14,-29,1,20,rim);
  rect(c,11,-23,8,2,edge);
  for(const sign of sides){
    diamond(c,sign*27,-1,12,dark?'#1e504c':'#77b876');
    crown(c,sign*29,-3,dark);
    for(let i=1;i<4;i++)rect(c,sign*(27-i*6),4+i*3,2,2,neon);
  }
  diamond(c,0,0,22,ink);diamond(c,0,-1,20,'#327a80');
  c.scale(1,slope);c.rotate(-Math.PI/4);
  c.strokeStyle='#ffe197';c.lineWidth=1.6;c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.stroke();
  for(const x of [-6,3])rect(c,x,-7,3,14,'#fff9dc');
  rect(c,-4,-1,10,3,'#fff9dc');
  c.restore();
}

export function towerLive(c:Ctx,t:number,night:number,working:number,celebrate:boolean,level:number){
  const top=height(level);
  c.save();
  if(t%2<.7){
    c.shadowBlur=5;c.shadowColor='#ff5462';
    rect(c,13,-top-31,4,3,'#ff5363');
    c.shadowBlur=0;
  }
  for(const side of sides){
    c.save();wall(c,42,side);
    const elevator=(1+Math.sin(t*.51+side))*0.5;
    rect(c,side<0?38:2,-32-Math.round((top-63)*elevator),2,5,'#fff9d3');
    for(let i=0;i<Math.min(8,working);i++){
      const x=3+(i*5%6)*6.5+Math.round(Math.sin(t*1.3+i));
      rect(c,x,-30-i*9,2,4,'#102437ad');
    }
    if(celebrate){
      c.shadowBlur=4;c.shadowColor='#ffbd37';
      for(let i=0;i<7;i++)rect(c,1+i*6,-top+24,4,2,(Math.floor(t*4)+i)%3?'#ffed98':'#ff9260');
    }
    c.restore();
  }
  // Employees cross the forecourt, then vanish inside the entrance.
  for(let i=0;i<(night>.7&&!working?1:3);i++){
    const phase=(t/13+i/3)%1;
    if(phase>.74)continue;
    const x=27+Math.round(9*(.74-phase));
    const y=15+Math.round(11*(.74-phase));
    rect(c,x-1,y-3,3,4,['#ff8c44','#23d5c5','#674da8'][i]);rect(c,x-1,y-5,3,2,'#ffcb8c');
    rect(c,x+Math.round(Math.sin(t*8)),y,2,2,'#1f2443');
  }
  c.restore();
}
