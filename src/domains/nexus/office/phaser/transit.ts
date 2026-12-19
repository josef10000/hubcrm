import {crossing80} from './crossing80';
export {signalTrip} from './crossing80';
import {streetSchedule70} from '../citizens70';
type Canvas = CanvasRenderingContext2D;
type Mode = 'bike'|'car'|'bus';
type Direction = 1|-1;
type Occupant = {x:number;y:number};
const ink='#202538', rubber='#151a2a', steel='#94a6b3', cream='#fff3cc';
const paints=[
  ['#dc5340','#ff9263','#993849'],['#5ab5af','#a1ead4','#276275'],
  ['#e5aa3e','#ffda84','#a45634'],['#687bb1','#b0c1e7','#484874'],
  ['#dfddd0','#fff4d7','#8994a6'],['#c77795','#efa896','#824767']
];
const skins=['#e4a377','#b27253','#fad3a0','#985942'];
const coats=['#f29a55','#447eb5','#f07577','#44aa99','#9671ae','#c85d4b','#f5c64e'];
const clip=(n:number)=>Math.max(0,Math.min(n,1));
const loop=(v:number,size:number)=>(v%size+size)%size;
function pixels(c:Canvas){
  return (x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
}

function vehicle(c:Canvas,mode:Mode,t:number,night:boolean,variant:number,door=0,wet=false){
  const r=pixels(c);
  const bus=mode==='bus',bike=mode==='bike',half=bus?37:bike?14:21;
  const [tone,shine,shade]=paints[variant%paints.length];
  const glass=night?'#4a565e':'#416780';
  r(-half+2,4,half*2,4,'#11213766');
  r(-half+4,8,half*2-5,1,'#11213738');
  if(wet){
    // Broken reflections across the wet asphalt sit below the axles.
    for(let i=0;i<4;i++){
      const shift=Math.round(Math.sin(t/320+i*2+variant)*2);
      r(shift-half+3+i,9+i*2,2*half-6-2*i,1,i%2?tone+'42':shine+'4e');
      if(night){
        r(shift-half-2,10+i*2,6-i,1,'#ff6f7388');
        r(shift+half-2,10+i*2,10-i,1,'#ffe79796');
      }
    }
  }
  if(night){
    if(!bike){
      for(let i=0;i<9;i++){
        const alpha=(wet?.16:.1)*(1-i/9);
        r(half+i*5,1-i,5,3+2*i,'rgba(255,235,166,'+alpha+')');
      }
      r(half-4,2,7,1,'#fff6a5');
      r(-half-4,0,6,2,'#ea54495a');
    }
    for(let i=0;i<6;i++)r(half+i*4,-2-i,4,3+i*2,'rgba(255,227,143,'+(.25-i*.033)+')');
    if(wet){
      r(-half,9,8,2,'#ff8c6555');r(half-6,9,12,2,'#fff9bd66');
      r(-half+4,13,3,1,'#ff9e6666');r(half-2,13,5,1,'#fff9be77');
    }
  }
  if(bike){
    const crank=t/122+variant;
    for(const x of [-9,9]){
      r(x-5,0,11,6,rubber);r(x-3,-2,7,10,rubber);
      r(x-4,1,9,4,steel);r(x-2,-1,5,8,steel);
      r(x-3,2,7,2,'#647180');r(x-1,0,3,6,'#647180');
      r(x+4*Math.cos(crank*1.8),3+4*Math.sin(crank*1.8),1,1,cream);
    }
    for(let i=0;i<6;i++){
      r(-9+i,3-i,2,1,shine);r(1+i,3-i,2,1,shine);r(9-i,3-2*i,2,2,tone);
    }
    r(-9,2,11,2,tone);r(-5,-3,11,2,tone);r(-6,-5,5,2,ink);
    r(3,-8,5,2,ink);r(7,-7,2,2,cream);
    const dy=Math.sin(crank*2)>.2?1:0;
    r(-6,-13+dy,7,9,ink);r(-5,-12+dy,6,7,tone);
    r(-8,-12+dy,4,7,shade);r(-6,-11+dy,2,3,shine);
    r(-1,-11+dy,3,4,shine);r(1,-8,5,2,skins[variant%4]);
    r(-3,-19+dy,7,7,ink);r(0,-16+dy,4,4,skins[variant%4]);
    r(-4,-19+dy,8,3,shine);r(-2,-20+dy,5,1,cream);r(3,-17+dy,3,1,tone);
    const foot=1+2*Math.cos(crank),height=2+2*Math.sin(crank);
    r(-4,-5,6,3,ink);r(foot-1,-3,2,4+height,ink);r(foot-1,height,4,1,cream);
    return;
  }
  if(bus){
    r(-37,-16,74,20,ink);r(-35,-18,70,24,ink);
    r(-35,-16,70,19,tone);r(-34,-16,68,2,shine);
    r(-29,-19,19,2,steel);r(-25,-19,10,1,cream);
    r(-36,-14,72,11,ink);
    for(let i=0;i<6;i++){
      const x=-34+9*i;
      r(x,-13,8,9,night?'#ffcf88':glass);
      r(x,-13,8,2,night?cream:'#88b7c4');
      if((i+variant)%3!==0){
        r(x+2,-10,4,4,ink);r(x+3,-8,3,2,skins[(i+variant)%4]);
        r(x+1,-6,6,2,shade);
      }
    }
    r(-35,-2,55,2,cream);r(-35,2,70,2,shade);
    r(30,-12,6,8,glass);r(31,-11,3,4,steel);
    r(19,-15,11,19,rubber);r(20,-14,9,2,'#ffc147');
    r(20+4*door,-11,4-door*4,12,glass);r(25,-11,4-door*4,12,glass);
    r(20,2,9,1,steel);
    if(door>.5){r(20,4,9,1,'#ffcf77');r(19,6,11,2,'#fdd06c80');}
  }else{
    r(-21,-4,42,9,ink);r(-19,-6,38,12,ink);
    r(-15,-9,25,5,ink);r(-12,-12,19,4,ink);
    r(-10,-13,15,2,tone);r(-9,-13,12,1,shine);
    r(-12,-10,17,5,glass);r(-14,-8,22,3,glass);
    r(-6,-11,2,6,ink);r(-12,-10,5,1,steel);
    r(0,-10,4,2,steel);r(4,-8,3,2,steel);
    r(-2,-9,3,4,ink);r(-1,-8,2,2,skins[variant%4]);
    r(-20,-4,40,8,tone);r(-18,-4,36,2,shine);r(-20,3,40,2,shade);
    r(-6,-4,1,8,shade);r(-4,-1,3,1,ink);r(8,-5,3,2,shade);
    r(17,3,4,2,steel);r(-21,3,4,2,steel);
  }
  const spread=bus?24:12;
  for(const x of [-spread,spread]){
    r(x-4,0,9,6,rubber);r(x-3,-1,7,9,rubber);
    r(x-2,1,5,5,steel);r(x-1,2,3,3,ink);
    r(x+2*Math.sin(t/68),3+2*Math.cos(t/68),1,1,cream);
  }
  r(half-4,-2,4,3,night?'#fffaab':cream);r(-half,-2,3,3,'#ff4c46');
}

function place(c:Canvas,x:number,y:number,direction:Direction){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(direction,1);
}

export function ride(c:Canvas,x:number,y:number,mode:Mode,direction:Direction,t:number,night:boolean){
  place(c,x,y,direction);
  vehicle(c,mode,t,night,mode==='car'?3:mode==='bus'?1:2);
  c.restore();
}

function pedestrian(c:Canvas,x:number,y:number,d:Direction,t:number,i:number,rain:boolean,still=false,vertical:Direction|0=0){
  place(c,x,y,d);
  const r=pixels(c),skin=skins[i%4],hair=i%3===1?'#653838':ink;
  const stride=still?0:Math.sin(t/140+i)*2;
  r(-4,-1,10,2,'#18253655');
  if(vertical){
    for(const side of [-1,1]){
      const foot=side*2;
      const lift=Math.max(0,side*stride);
      r(foot-1,-7,3,7-lift,ink);r(foot-1,-1-lift,3,1,cream);
    }
  }else for(const step of [-stride,stride]){
    r(step-1,-7,2,6,ink);r(step-1,-2,3,2,ink);r(step,-1,3,1,cream);
  }
  c.translate(0,Math.abs(stride)>1?0:-1);
  r(-4,-15,8,9,ink);r(-3,-14,6,7,coats[i%coats.length]);
  r(-4,-20,8,7,hair);r(-3,-21,6,1,hair);
  r(-1,-18,5,5,skin);r(2,-17,1,2,ink);r(-2,-19,5,1,hair);
  if(i%3===1){r(-5,-20,3,4,hair);r(-5,-17,2,4,hair);}
  if(i%4===0){r(-4,-21,8,3,'#f9c856');r(-1,-19,7,1,'#db9043');}
  if(vertical){
    r(-4,-20,9,7,hair);
    if(vertical>0){
      r(-3,-18,7,5,skin);r(-2,-17,1,2,ink);r(2,-17,1,2,ink);
    }else{
      r(-3,-13,7,6,ink);r(-2,-12,5,4,'#b46c46');r(-2,-11,5,1,'#e69967');
    }
    for(const side of [-1,1]){
      r(side*5-1,-13,2,4+stride*side,coats[i%coats.length]);
      r(side*5-1,-9+stride*side,2,2,skin);
    }
  }
  if(rain){
    r(5,-26,1,16,ink);r(1,-11,5,2,skin);
    const color=coats[(i+3)%coats.length];
    r(-7,-25,20,2,ink);r(-6,-27,18,3,color);r(-4,-29,14,3,color);
    r(1,-30,6,4,color);r(3,-31,1,2,ink);r(-3,-28,5,1,cream);
  }else if(!vertical){
    r(-1-stride,-13,2,5,coats[i%coats.length]);r(-1-stride,-9,2,2,skin);
    if(i%3===0){
      r(-2-stride,-7,4,2,ink);r(-3-stride,-6,6,5,'#b66e40');r(-3-stride,-6,5,4,'#ffcd80');
    }else if(i%3===1){r(-5,-14,3,7,'#453e51');r(-5,-13,2,4,'#665e7a');}
  }
  c.restore();
}

function signal(c:Canvas,x:number,y:number,route:ReturnType<typeof crossing80>,night:boolean){
  const r=pixels(c);
  r(x-4,y,10,2,'#13263669');r(x-1,y-32,3,33,ink);r(x,y-13,1,12,steel);
  r(x-5,y-34,11,22,ink);r(x-4,y-33,9,20,'#364352');r(x-5,y-34,11,1,steel);
  const lamps=['red','amber','green'];
  for(let i=0;i<3;i++){
    const lit=route.lamp===lamps[i];
    const color=['#ff5555','#ffca48','#52f4ae'][i];
    const top=y-32+i*6;
    r(x-3,top,7,6,rubber);
    if(lit&&night)r(x-6,top-3,13,12,color+'30');
    r(x-2,top+1,5,4,lit?color:'#424854');
    if(lit)r(x-1,top+1,3,1,cream);
  }
  // Small, separate walk display faces the pedestrians, not the driver.
  const dx=x+(y>300?7:-15);
  r(dx,y-18,9,12,ink);
  const go=route.walk?'#50fab4':'#ff6055';
  r(dx+3,y-17,3,2,go);r(dx+3,y-14,3,4,go);
  r(dx+(route.walk?1:3),y-10,2,3,go);r(dx+(route.walk?6:4),y-10,2,3,go);
  r(dx+1,y-14,2,route.walk?2:4,go);r(dx+6,y-14,2,route.walk?2:4,go);
}

export function traffic(c:Canvas,t:number,night:boolean,rain:boolean,agents:readonly Occupant[]=[],hour=night?22:12){
  const schedule=streetSchedule70(0,hour,rain);
  const tr=c.getTransform();
  const inView=(x:number)=>tr.a*x+tr.e>=-80*Math.abs(tr.a)&&tr.a*x+tr.e<c.canvas.width+80*Math.abs(tr.a);
  const reserved=(x:number,y:number)=>agents.some(p=>Math.abs(p.y-y)<16&&Math.abs(p.x-x)<78);
  const moving=(x:number,y:number,mode:Mode,d:Direction,i:number,door=0)=>{
    if(!inView(x)||reserved(x,y))return;
    place(c,x,y,d);vehicle(c,mode,route.offset*20,night,i,door,rain);
    if(mode!=='bike'&&route.lamp!=='green'){
      const rear=mode==='bus'?-37:-21;
      const r=pixels(c);r(rear-3,-3,7,5,'#ff384b55');r(rear,-2,3,3,'#ff8674');
    }
    c.restore();
  };
  for(let row=0;row<3;row++){
    const dir=row===1?-1:1;
    for(let j=0;j<schedule.walkers;j++){
      const x=loop(j*2142/schedule.walkers+row*131+dir*t/(43+row*8),2142)-71;
      if(inView(x))pedestrian(c,x,[220,242,343][row],dir,t,j+row*11,rain);
    }
  }
  // A four-second pedestrian phase is shared by every crossing. Vehicles brake
  // to positions between the crossings in both directions.
  const route=crossing80(t);
  const arrivals=(schedule.rush?[66,191,287,380]:schedule.quiet?[260]:[66,210,356]).map(gap=>gap-route.offset);
  // Passengers walk to the front door from the kerb and vanish behind the bus.
  // The alighting passenger continues into the block, away from the traffic lane.
  const {phase,cross}=route;
  for(let i=0;i<4;i++){
    const door=101+500*i;
    if(!inView(door)||reserved(door+24,269))continue;
    if(phase<1800||phase>10500){
      const elapsed=phase>10500?phase-16000:phase;
      const approach=clip((elapsed+5500)/4000);
      const boarding=clip((elapsed-800)/1000);
      pedestrian(c,door-68*(1-approach)-7*(1-boarding),247+19*boarding,1,t,i+4,rain&&boarding<.1,approach===1&&boarding===0);
    }
    if(phase>1900&&phase<6800){
      const exit=clip((phase-1900)/1000);
      pedestrian(c,door+Math.max(0,phase-2900)/50,266-22*exit,1,t,i+9,rain&&exit===1);
    }
  }
  for(let i=0;i<5;i++){
    const busX=loop(375+500*i-route.offset,2500)-250;
    moving(busX,269,'bus',-1,i%2?1:3,route.door);
    for(const [j,gap] of arrivals.entries()){
      moving(loop(375+500*i+gap,2500)-250,269,'car',-1,(2*i+j)%6);
    }
  }
  for(let i=0;i<5*schedule.cars;i++){
    const slots=schedule.rush?[8,104,176,356]:schedule.quiet?[8]:[8,173,338];
    const x=loop(slots[i%schedule.cars]+Math.floor(i/schedule.cars)*500+route.offset+100,2500)-100;
    moving(x,296,'car',1,(i+2)%6);
  }
  for(let i=0;i<4;i++){
    const x=i*500+250;
    if(!inView(x))continue;
    signal(c,x+36,248,route,night);
    signal(c,x-36,318,route,night);
    c.fillStyle='#e5dfd3';
    c.fillRect(x+31,255,2,24);c.fillRect(x-33,286,2,24);
    for(let person=0;person<2;person++){
      const returning=Math.floor(t/16000)%2===1;
      const y=245+75*(returning?1-cross:cross);
      const walk=clip((phase-3600)/5700);
      const dx=Math.min(walk,1-clip((phase-9300)/6100))*75;
      pedestrian(c,x+person*13-6+dx,y,phase>9300?-1:1,t,2*i+person,rain,dx===0&&(cross===0||cross===1),cross>0&&cross<1?(returning?-1:1):0);
    }
  }
  for(let i=0;i<5;i++){
    moving(loop(500*i-route.offset,2500)-100,327,'bike',-1,i);
  }
}
