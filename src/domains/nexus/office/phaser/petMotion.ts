// Positive velocity faces right, independently of which side of the mat the pet is on.
export function clubMotion(i:number,t:number,active:boolean){
  const phase=t+1700*i;
  const u=active?(t%4300)/4300:0;
  const angle=(u-.12)*Math.PI*1.15;
  const chase=Math.max(0,Math.sin(angle));
  if(active&&i>1)return {dx:i===2?6:-6,dy:0,dir:i===2?-1:1,moving:false,u,chase};
  if(active&&i===0)return {dx:-93*chase,dy:-52*chase,dir:Math.cos(angle)>0?-1:1,moving:chase>0,u,chase};
  const p=active?t/330:phase/1800;
  return {dx:Math.sin(p)*(active?46:40),dy:active?-Math.abs(Math.sin(p))*14:0,
    dir:Math.cos(p)>=0?1:-1,moving:Math.abs(Math.cos(p))>.09,u,chase};
}

export function parkMotion(i:number,time:number,active:boolean){
  const playing=active&&i<2;
  const phase=playing?time/690:time/2300+i*1.4;
  const moving=playing||!active;
  return {phase,dx:moving?Math.sin(phase)*(playing?45:9):0,
    dir:moving?(Math.cos(phase)>=0?1:-1):i===3?1:-1,
    stride:moving?Math.cos(phase)*Math.sin(time/(playing?80:150)):0};
}
