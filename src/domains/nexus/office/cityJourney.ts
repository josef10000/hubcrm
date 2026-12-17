import type { OfficeAgent } from './officeModel';
import {shopFor,shops} from './urbanHours';

export const blocks=['plaza','market','lake','parking'] as const;
export type Block=typeof blocks[number];
export function blockOf(id:string){
  return blocks.find(key=>id.startsWith('club-'+key+'-'));
}
export function center(key:Block){return blocks.indexOf(key)*500+250;}
const clamp=(value:number)=>Math.max(0,Math.min(1,value));

/** Everything here is a local projection. A runtime task removes the traveler synchronously. */
export function journey(agent:OfficeAgent,block:Block,since:number,now:number,queue=0){
  if(!['idle','break'].includes(agent.status)||agent.walking)return;
  const age=Math.max(0,(now-since)/1000);
  const choice=shopFor(block,agent.look,now);
  const seed=Math.abs(agent.look);
  const target=choice?shops[choice].x:center(block)+(seed%5-2)*35;
  const mode=(['bike','bus','car'] as const)[seed%3];
  const direction:1|-1=target<250?-1:1;
  const lane=direction===1?296:269;
  const walk=block==='plaza';
  // Start at the lobby doors. Wait at the curb, ride and walk to the shop.
  const start=mode==='bus'?125:250;
  const end=mode==='bus'?center(block)-125:target;
  const rideTime=walk?0:Math.abs(end-start)/(mode==='bike'?127:183);
  const travel=walk?clamp((age-1)/4):clamp((age-3)/rideTime);
  const after=age-3-rideTime;
  const riding=!walk&&age>=3&&after<0;
  const visitAt=17+queue*3;
  const visiting=age>=visitAt&&age<visitAt+3&&!!choice;
  const done=age>=visitAt+3;
  const offset=(seed%7-3)*9;
  let x=walk?250+(target-250)*travel:
    age<3?250+(start-250)*clamp((age-1)/2):
    riding?start+(end-start)*travel:end+(target-end)*clamp(after/2);
  let y=riding?lane:age<1?201+age*36:237;
  if(!riding&&choice&&queue>0&&age<visitAt-2){
    x+=Math.min(1,(visitAt-2-age)/1.8)*Math.min(1,Math.max(0,age-12))*Math.min(64,queue*19);
  }
  if(!riding && age>=visitAt-2){
    y-=34*clamp((age-visitAt+2)/2)*(1-clamp((age-visitAt-3)/2));
    if(done){
      x+=(offset+Math.sin((age-visitAt-5)/5)*28)*clamp((age-visitAt-5)/2);
      y-=seed%3*5;
    }
  }
  return {x,y,mode,direction,riding,visiting,choice,done,walking:age<15||age>=visitAt-2&&age<visitAt||age>=visitAt+3&&age<visitAt+6};
}
