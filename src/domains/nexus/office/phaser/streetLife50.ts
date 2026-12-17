import {ride} from './transit';

const ink='#20283c',shadow='#13223856',cream='#ffefd0';
const coats=['#e57455','#5aacc1','#deae43','#56b68a','#b87bc5','#ed8092'];
const skin=['#edaa7a','#a26247','#fad0a0','#c67e59'];
const mod=(value:number,period:number)=>((value%period)+period)%period;

/** Local 500px avenue slice. All motion follows the same clock as the bus.
 * No random state or agent records, so culling and revisiting a block are safe. */
export function streetLife50(c:CanvasRenderingContext2D,index:number,t:number,hour:number,night:boolean,rain=false){
  const rush=hour>=6&&hour<10||hour>=17&&hour<20;
  const lunch=hour>=11&&hour<15;
  const quiet=hour>=23||hour<5;
  const r=(x:number,y:number,w:number,h:number,color:string)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  const local=(x:number,y:number,dir:number,draw:()=>void)=>{
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir,1);
    draw();c.restore();
  };
  function person(i:number,step:number,hat=false,job=false){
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
    if(rain){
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
    person(index+3,0,true,true);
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
  if(index%3===2){
    local(424,217,1,flowers);
    if(!rain&&!night&&hour>=6&&hour<16)local(394,217,1,()=>{
      person(3,0,true,true);
      r(2,-12,9,2,skin[3]);r(7,-13,9,7,ink);r(8,-12,7,5,'#58abaf');
      r(15,-12,4,2,ink);r(17,-14,4,2,'#83dfd1');
      for(let j=0;j<8;j++){
        const k=mod(t*1.9+j/8,1);
        r(20+k*10,-13-k*8+k*k*15,1,2,'#80d6eb');
      }
    });
  }else if(index%3===1&&hour>=10&&hour<22){
    local(389,218,1,stand);
    if(lunch||hour>=18)local(365,222,1,()=>person(index,0));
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
