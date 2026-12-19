import {center,journey,type Block} from '../cityJourney';
import type {OfficeAgent} from '../officeModel';
import {shops} from '../urbanHours';

const cycle=16000,dwell=4000;
const clip=(n:number)=>Math.max(0,Math.min(n,1));
const phaseOf=(ms:number)=>(ms%cycle+cycle)%cycle;

// The bus stop, zebra crossings and the agent walk in avenue share the same epoch.
export function crossing80(ms:number){
  const phase=phaseOf(ms);
  const p=clip((phase-dwell)/(cycle-dwell));
  const offset=500*(Math.floor(ms/cycle)+p*p*(3-2*p));
  const door=clip(Math.min((phase-250)/500,(3750-phase)/500));
  const lamp=phase<dwell?'red':phase<14500?'green':'amber';
  return {phase,offset,door,lamp,walk:phase>=250&&phase<3750,cross:clip((phase-500)/2900)};
}

// One-way paths have a ten second travel budget, then two seconds on foot.
// If a red phase interrupts the ride, wait before the stripe, or at the kerb
// before boarding. Keep the original store visit and mission timing intact.
export function signalTrip(agent:OfficeAgent,block:Block,since:number,now:number,delay:number,clock:number){
  const trip=journey(agent,block,since,now,delay);
  const elapsed=now-since-3000;
  if(!trip||block==='plaza'||elapsed<0||elapsed>=12000)return trip;
  const target=trip.choice?shops[trip.choice].x:center(block)+(Math.abs(agent.look)%5-2)*35;
  const bus=trip.mode==='bus',start=bus?125:250,end=bus?center(block)-125:target;
  const phase=phaseOf(clock-elapsed);
  const launch=Math.max(0,dwell-phase);
  const brake=Math.min(10000,cycle-phase);
  const restart=Math.min(10000,brake+dwell);
  const speed=Math.max(trip.mode==='bike'?.127:.183,(end-start)/(brake-launch+10000-restart));
  const expected=start+speed*(brake-launch);
  // Avoid stopping on the crossing even for a long bus.
  const stripe=250+500*Math.round((expected-250)/500);
  const stop=expected>=end?end:Math.max(start,Math.abs(expected-stripe)<78?stripe-78:expected);
  const resumedSpeed=Math.max(speed,(end-stop)/Math.max(1,10000-restart));
  const arrival=stop===end?launch+(end-start)/speed:restart+(end-stop)/resumedSpeed;
  if(elapsed>=arrival){
    trip.x=end+(target-end)*clip((elapsed-arrival)/2000);
    trip.y=237;trip.riding=false;
    trip.walking=target!==end&&elapsed<arrival+2000;
  }else if(elapsed<launch||stop===start&&elapsed<restart){
    trip.x=start;trip.y=237;trip.riding=false;trip.walking=false;
  }else{
    trip.x=elapsed<brake?Math.min(start+speed*(elapsed-launch),stop):stop+Math.max(0,elapsed-restart)*resumedSpeed;
    trip.y=296;trip.riding=true;trip.walking=false;
  }
  return trip;
}
