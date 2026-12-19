import {errand80,citizen70,parking70,streetSchedule70} from '../citizens70';
import {ride} from './transit';

const ink='#20283c',shadow='#13223856',cream='#ffefd0';
const coats=['#e57455','#5aacc1','#deae43','#56b68a','#b87bc5','#ed8092'];
const skin=['#edaa7a','#a26247','#fad0a0','#c67e59'];
const mod=(value:number,period:number)=>((value%period)+period)%period;

/** Local 500px avenue slice. All motion follows the same clock as the bus.
 * No random state or agent records, so culling and revisiting a block are safe. */
export function streetLife50(c:CanvasRenderingContext2D,index:number,t:number,hour:number,night:boolean,rain=false,storeHour=hour){
  const schedule=streetSchedule70(index,hour,rain,storeHour);
  const {rush,quiet}=schedule;
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  const local=(x:number,y:number,dir:number,draw:()=>void)=>{
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1);
    draw();c.restore();
  };
  function person(i:number,step:number,hat=false,job=false,covered=false){
    const tone=skin[i%4],coat=coats[i%6],hair=i%3===1?'#703e36':ink;
    const bob=Math.abs(step)>1?-1:0;
    r(-6,-1,13,2,shadow);
    for(const d of [step,-step]){
      r(d*.5,-7,2,4,ink);r(d,-4,2,4,ink);r(d,-1,4,1,cream);
    }
    r(-4,-15+bob,9,9,ink);r(-3,-14+bob,7,7,coat);
    r(-3,-14+bob,6,1,'#ffffff66');r(-3,-8+bob,7,1,'#1a263f50');
    r(-4,-21+bob,9,7,hair);r(-3,-22+bob,6,1,hair);
    if(i%3===1)r(-6,-20+bob,3,6,hair);
    r(-1,-19+bob,6,5,tone);r(3,-18+bob,1,2,ink);r(-1,-19+bob,3,1,hair);
    if(hat){
      r(-4,-22+bob,8,3,job?'#dfad62':coat);
      r(-5,-20+bob,12,1,job?'#875536':ink);
    }
    if(rain&&!covered){
      r(6,-28,1,18,ink);r(1,-12,5,2,tone);
      r(-6,-27,21,3,ink);r(-5,-28,19,3,coat);r(-2,-30,13,3,coat);
      r(2,-31,6,6,'#ffffff4d');r(4,-32,1,2,ink);
    }else{
      r(-2-step*.5,-13+bob,3,5,ink);r(-1-step*.5,-13+bob,2,3,coat);
      r(-1-step*.5,-10+bob,3,2,tone);
    }
  }

  function dog(step:number){
    // Slack leash, bouncing collar and a wagging tail.
    const wag=Math.sin(t*12);
    for(let j=0;j<18;j++)r(j-step*.5,-9+Math.sin(Math.PI*j/18)*2,2,1,ink);
    r(9,0,17,2,shadow);
    r(10,-8+wag,2,4,'#9b583e');r(9,-9+wag,2,2,cream);
    for(const j of [13,19])r(j+step*.55,-4,2,5,ink);
    r(11,-7,11,5,ink);r(12,-7,9,4,'#dd904f');r(16,-6,5,3,cream);
    r(18,-11,6,6,'#d98846');r(17,-11,3,5,'#87432d');
    r(22,-10,1,2,ink);r(21,-8,5,2,cream);r(25,-8,2,1,ink);r(18,-6,5,1,'#ce4048');
  }

  function flowers(){
    r(-17,-1,36,3,shadow);
    for(let i=0;i<7;i++){
      const y=-12+(i*7)%4;
      r(i*4-13,y,3,8,'#2c6846');r(i*4-14,y,3,3,i%2?'#ff9469':'#ffda69');
      r(i*4-13,y+1,1,1,cream);
    }
    r(-16,-7,32,8,ink);r(-15,-6,30,6,night?'#754755':'#b4654a');
    r(-16,-7,32,2,night?'#935c53':'#ebae73');
  }

  function stand(){
    person(citizen70(index,'vendor').look,0,true,true,true);
    r(-17,0,34,2,shadow);
    for(const j of [-10,9])r(j,-4,4,5,ink);
    r(-14,-10,29,9,ink);r(-13,-9,27,6,'#54a994');r(-13,-8,27,1,'#a4e6cd');
    r(-16,-12,33,3,'#d08851');r(-12,-21,2,10,ink);
    for(let j=0;j<5;j++)r(-8+j*4,-15,4,3,j%2?'#e47542':'#ffce66');
    for(let j=-3;j<=3;j++){
      const h=9-2*Math.abs(j);
      r(j*5-2,-19-h,5,h,j%2?'#d65a4f':cream);
      r(j*5-2,-20,5,2,'#54264066');
    }
    r(-1,-30,3,2,'#f7cb6c');
  }

  c.save();
  if(night)c.globalAlpha*=.84;
  // Small neighbourhood routines share a clock with the street. Their
  // portraits and duties depend on the block, never on the visitor count.
  // Only an open storefront can receive a visitor. The glass slides apart
  // before the resident steps in, then hides the sprite behind the threshold.
  const visit=errand80(index,storeHour,t);
  if(visit){
    const {door,openness,shop,carrying}=visit;
    if(openness>0){
      const half=Math.round(9*openness);
      r(door-half,165,half*2,33,ink);
      r(door-half+1,167,half*2-1,27,night?'#94534a':'#4e3b49');
      r(door-half,194,half*2,4,'#ecb469');
      for(const d of [-1,1]){
        r(door+d*half,165,1,33,cream);
        r(door+d*(half+1),180,1,7,'#f4ac56');
      }
    }
    if(!visit.inside)local(visit.x,visit.y,visit.direction,()=>{
      person(visit.resident.look,visit.walking?Math.sin(t*8)*2:0,false,false,visit.y<203);
      if(!carrying)return;
      if(shop==='cafe'){
        const lift=!visit.walking?2+Math.sin(t*2)*2:0;
        r(4,-13-lift,4,5,cream);r(3,-14-lift,6,2,'#875241');
        r(4,-11-lift,4,1,'#45948c');
      }else if(shop==='books'){
        r(2,-13,visit.reading?10:5,7,'#b95641');
        if(visit.reading){r(3,-12,8,5,cream);r(6,-12,1,5,ink);}
      }else{
        const bob=visit.walking?Math.sin(t*7):0;
        r(3,-10+bob,5,5,ink);r(4,-9+bob,3,3,cream);
        r(1,-8+bob,9,8,ink);r(2,-7+bob,7,6,shop==='grocery'?'#6cc284':'#ffc770');
        if(shop==='grocery'){
          r(3,-10+bob,2,5,'#ffbf66');r(6,-9+bob,3,3,'#42784a');
        }
      }
    });
  }
  if(schedule.barista){
    local(56,199,1,()=>{
      person(citizen70(index,'barista').look,0,true,true,true);
      r(-4,-12,8,7,cream);r(-3,-9,6,3,'#8a4f3d');
      r(-11,-6,28,7,ink);r(-10,-5,26,5,'#aa6440');r(-11,-6,28,2,'#ffcf81');
      for(const x of [1,9]){
        r(x,-9,4,3,cream);r(x,-9,4,1,'#6e3b33');r(x+4,-8,1,1,cream);
        for(let j=0;j<3;j++){
          const v=mod(t*.7+j/3,1);
          r(x+2+Math.sin(v*7),-12-v*9,1,2,'#ffffffaf');
        }
      }
    });
  }
  if(schedule.reader){
    local(442,203,-1,()=>{
      person(citizen70(index,'reader').look,0,false,false,true);
      r(0,-13,11,7,ink);r(1,-12,9,5,cream);r(5,-12,1,5,'#bb7047');
      r(2,-11,Math.sin(t*2)>.86?7:2,1,'#947163');
    });
  }
  if(schedule.courier){
    const phase=mod(t+index*13,28);
    const pickup=Math.min(1,Math.max(0,(phase-2)/5));
    const drop=Math.min(1,Math.max(0,(phase-19)/5));
    const moving=phase>2&&phase<7||phase>19&&phase<24;
    const delivery=index===1&&visit?.shop==='restaurant'?250:86;
    const x=165+(delivery-165)*(pickup-drop);
    // Courier leaves the scooter for a hand delivery and returns empty.
    local(167,212,-1,()=>{
      for(const dx of [-8,8]){r(dx-3,-6,7,7,ink);r(dx-1,-4,3,3,cream);}
      r(-11,-9,20,4,'#ba4941');r(-8,-10,11,3,ink);
      r(5,-14,3,9,ink);r(7,-12,4,3,'#fdb853');r(5,-15,2,2,cream);
      r(-12,-16,10,7,ink);r(-11,-15,8,5,'#e0673c');
    });
    local(x,207,(phase<16?-1:1)*(delivery<165?1:-1),()=>{
      person(citizen70(index,'courier').look,moving?2*Math.sin(t*8):0,true,false,phase>=7&&phase<19);
      if(phase<10){
        r(2,-14,10,9,ink);r(3,-13,8,7,'#ecb664');r(6,-13,2,5,cream);
      }
    });
  }
  if(schedule.garden){
    local(424,217,1,flowers);
    if(!rain&&schedule.gardener)local(394,217,1,()=>{
      person(citizen70(index,'gardener').look,0,true,true);
      r(2,-12,9,2,skin[3]);r(7,-13,9,7,ink);r(8,-12,7,5,'#58abaf');
      r(15,-12,4,2,ink);r(17,-14,4,2,'#83dfd1');
      for(let j=0;j<8;j++){
        const k=mod(t*1.9+j/8,1);
        r(20+k*10,-13-k*8+k*k*15,1,2,'#80d6eb');
      }
    });
  }else if(schedule.vendor){
    local(389,218,1,stand);
    if(schedule.regular&&!visit){
      const progress=mod(t+index*3,32),walk=Math.max(0,6-progress,progress-26);
      local(365-walk*13,222,progress<20?1:-1,()=>{
        person(citizen70(index,'regular').look,walk?Math.sin(t*8)*2:0);
        if(progress>11){r(2,-11,6,4,cream);r(3,-12,4,2,'#ff9748');}
      });
    }
  }

  if(index===3){
    const park=parking70(t);
    // The manoeuvring car stays in the paved parking area behind the curb.
    local(park.x,park.y,1,()=>{
      c.rotate(park.angle);
      r(-13,-15,29,36,shadow);
      r(-14,-17,28,34,ink);r(-11,-19,22,38,ink);
      r(-13,-16,26,32,'#d16343');r(-10,-18,20,36,'#ef8356');
      r(-11,-12,22,22,'#233649');r(-9,-10,18,19,'#70a4af');
      r(-10,-8,20,10,'#c15538');r(-9,-8,18,8,'#f29161');
      r(-9,3,4,1,'#caf1f1');r(-8,13,16,1,'#b24c34');
      for(const dx of [-10,6]){
        r(dx,-17,5,3,park.reversing?cream:'#972c3a');
        r(dx,14,5,3,night&&!park.parked?'#fffabe':cream);
        if(night&&!park.parked)r(dx-1,17,7,7,'#ffe58b55');
      }
      r(-4,15,8,2,ink);
    });
  }
  if(schedule.shelter){
    // A short walk under the canopy; fold the umbrella only once sheltered.
    const step=mod(t+index*5,19);
    const offset=Math.max(0,step-14,5-step)*6;
    const x=index%2?315:152;
    local(x,224,1,()=>{
      r(-20,-27,3,28,ink);r(15,-27,3,28,ink);r(-17,-25,32,23,'#75b8cd63');
      r(-17,-6,31,3,ink);r(-17,-6,31,1,'#f6bd71');
      local(-9,0,1,()=>person(citizen70(index,schedule.gardener?'gardener':'driver').look,0,true,false,true));
      local(5+offset,1,step<13?-1:1,()=>person(index+7,offset?Math.sin(t*6)*2:0,false,false,offset<7));
      r(-23,-30,45,5,ink);r(-22,-29,43,3,'#467684');r(-21,-29,41,1,'#a9ebea');
      r(-16,-25,29,1,night?'#ffeaba':'#73949a');
    });
  }
  // Draw the same walkers in adjoining blocks when they straddle a seam.
  // Restrict only this pass to the block to avoid painting them twice.
  c.beginPath();c.rect(0,175,500,168);c.clip();
  function pass(distance:number,period:number,y:number,dir:1|-1,draw:()=>void){
    let x=mod(distance*dir-index*500+36,period)-36;
    for(;x<536;x+=period)local(x,y,dir,draw);
  }
  if(!quiet){
    pass(20*t+156,night?2000:1000,231,1,()=>{
      const step=Math.sin(t*7)*2;
      person(2,step);dog(step);
    });
    if(hour>=11){
      pass(17*t+310,night&&!rush?2000:1000,239,-1,()=>{
        person(1,Math.sin(t*5.7)*2);
        local(-13,3,1,()=>person(4,Math.sin(t*5.7+1.8)*2));
      });
    }
    if(!rain&&(rush||hour===5)){
      pass(43*t+85,1000,216,-1,()=>person(3,3*Math.sin(t*11),true));
      pass(42*t+167,1000,323,-1,()=>ride(c,0,0,'bike',1,t*1000,night));
    }
    if(rush){
      // The bus arrives at second zero, opens, then departs at second four.
      const s=mod(t+8,16)-8;
      for(let j=0;j<2;j++){
        const progress=(s-1.6-j*.65)/.7;
        if(progress>=1)continue;
        const waiting=Math.max(0,-s-1+j*.45);
        const x=77-j*15-waiting*18+Math.max(0,progress)*(24+j*15);
        local(x,246+Math.max(0,progress)*12,1,()=>person(index+j,waiting||progress>0?2*Math.sin(t*7):0));
      }
    }
  }else{
    pass(21*t+92,4000,231,1,()=>person(4,Math.sin(t*7)*2));
  }
  c.restore();
}
