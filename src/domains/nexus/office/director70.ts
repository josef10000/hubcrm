import {outdoorKey} from './outside45';
import type {OfficeAgent,OfficeFloor} from './officeModel';
import type {CityVisual60} from './cityTypes60';
export type CameraFeed70={agents:OfficeAgent[];live:boolean;events?:{agentId?:string;occurredAt:number}[];signals?:CityVisual60['events'];rain?:boolean};
export function direct70(deck:OfficeFloor[],feed:CameraFeed70,since:number,now:number){
  const fresh=(n?:number)=>!!n&&n>since&&n<=now&&now-n<14000;
  const event=feed.events?.filter(e=>fresh(e.occurredAt)).sort((a,b)=>b.occurredAt-a.occurredAt)[0];
  const leader=feed.live&&event&&feed.agents.find(a=>a.id===event.agentId&&a.status!=='offline');
  if(leader&&deck.some(f=>f.id===leader.floorId))return {floor:leader.floorId,agent:leader.id,at:event.occurredAt};
  const signal=Object.entries(feed.signals??{}).filter(([,at])=>fresh(at)).sort((a,b)=>b[1]-a[1])[0];
  if(!signal)return;
  const [kind,at]=signal;
  const key=kind==='shipped'||kind==='received'?'parking':kind==='sale'||kind==='launch'?'market':'plaza';
  const venue=deck.find(f=>outdoorKey(f.areas)===key);
  if(venue)return {floor:venue.id,at};
}
