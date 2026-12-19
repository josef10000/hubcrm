type Pen=CanvasRenderingContext2D;
const colors=['#ee6051','#ffd24c','#83c8eb','#f2efe4','#37bbb0','#de7852','#485477'];
export function movement(c:Pen,t:number,night:number,hour:number,rain:boolean,volume:number,delivery:boolean,working:number){
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function at(i:number,j:number,swap:boolean,draw:()=>void){
    c.save();c.translate(Math.round((i-j)*100)*(swap?-1:1),Math.round((i+j)*51));draw();c.restore();
  }
  const quiet=hour<6||hour>=23;
  for(let k=0;k<20;k++){
    if(k%10===0||k%10===9)continue;
    const road=k%10-4.5,swap=k>=10;
    const phase=(t+k%10*3+(swap?8:0))%16;
    const green=phase<7;
    const progress=Math.floor((t+k%10*3+(swap?8:0))/16)+Math.min(1,phase/7);
    for(let n=0;n<(quiet?1:2+Math.floor(volume*2));n++){
      const id=k*13+n*23,dir=(n+k)%2?1:-1;
      const bus=id%9===0,truck=!bus&&(id%7===0||delivery&&n===0&&k===12);
      const bike=id%5===3&&!truck&&!bus;
      const x=((progress+id+.19)%9-4.5)*dir;
      const side=(swap?-1:1)*dir;
      at(x,road+.046*dir,swap,()=>{
        c.scale(side,dir);
        if(night>.4&&!bike){
          c.fillStyle='#ffe49542';c.beginPath();c.moveTo(3,0);c.lineTo(21,5);c.lineTo(16,14);c.fill();
        }
        c.scale(1,dir);c.transform(1,dir*.51,0,1,0,0);
        const w=bus?25:truck?18:12,color=bus?'#00aea9':truck?'#f79539':colors[id%7];
        if(bike){
          for(const u of [-3,2])r(u,-2,3,3,'#26304b');
          r(-2,-3,5,2,color);r(-1,-6,3,4,'#204667');r(-1,-8,3,2,'#ffcd77');return;
        }
        r(-w/2,-2,w,5,'#10182970');
        for(const u of [-w/2+2,w/2-4])r(u,-1,3,3,'#192339');
        r(-w/2,-6,w,6,color);r(-w/2+1,-8,w-3,4,'#24394c');
        r(-w/2,-9,w-2,2,truck?'#e2dbc8':'#eeeef4');
        if(bus){
          for(let u=-11;u<9;u+=4)r(u,-7,1,4,color);
          if(phase>=8&&phase<14){
            r(6,-7,4,7,'#253747');
            for(let j=0;j<3;j++){
              const p=Math.min(1,(phase-8-j)/3);
              if(p<0||p===1)continue;
              const x=7+(1-p)*(10+j*3),y=(1-p)*9;
              r(x,y-5,3,5,colors[(j+k)%7]);r(x,y-8,3,3,'#ffcd77');
            }
          }
        }
        if(truck)r(-w/2,-8,w-6,7,'#eee8ce');
        r(w/2-2,-4,2,2,'#fff4a2');r(-w/2,-3,2,2,green?'#a54347':'#ff3e20');
      });
    }
    for(let j=-4;j<4;j+=2)at(j+.5,road,swap,()=>{
      r(-6,-4,2,7,'#243441');r(-7,-6,4,4,'#1c293e');r(-6,-5,2,2,green?'#65ffa3':'#ff5342');
    });
  }
  for(let i=0;i<(quiet?22:95+volume*52+Math.min(working,15));i++){
    const s=t*(rain?.17:.118)+i*1.37;
    const p=s%2;
    const dir=p<1?1:-1;
    const x=(i*7%9)-4+(1-Math.abs(p-1)-.5)*(i%7===0?1:.68);
    at(x,(i*5%9)-4+(i%2?.405:-.405),i%3===0,()=>{
      const step=Math.sin(s*45);
      r(-2,0,6,2,'#13213055');
      for(const d of [-1,1])r(d,-2,1,2+step*d,'#16223b');
      r(-1,-6,3,4,colors[i%7]);r(-1,-8,3,3,'#efb683');r(-1,-9,3,2,'#322741');
      if(rain){r(-4,-10,9,3,colors[(i+2)%7]);r(-2,-11,5,1,'#fff4cd');}
      if(i%11===2){r(-1,-9,4,2,'#ffc036');r(2,-5,4,4,'#b77736');}
      if(i%13===0){r(dir*6-2,0,5,2,'#723c32');r(dir*8-1,-2,3,3,'#cd884a');}
    });
  }
}
