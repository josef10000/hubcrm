import {activeLandmarks, type Chronicle} from './cityChronicle';
import type {Snapshot60} from './progression60';
import type {Scene} from './panorama90/scene';

// Never blend today’s catalog, staff, traffic or weather into a historical frame.
export function replayScene(row:Snapshot60, chronicle:Chronicle):Scene {
  return {
    replay:true,
    landmarks:activeLandmarks(chronicle,row.day),
    products:row.products, sales:row.sales??0, working:0, agents:0, niches:0,
    visual:{level:row.level,crowd:0,events:{},signs:[]}
  };
}

// Retain expansion dates and visible landmarks even when skipping days in a long run.
export function chapters(history:Snapshot60[],record:Chronicle){
  const sample=Math.max(1,Math.ceil(history.length/32));
  let previous='';
  return history.flatMap((row,i)=>{
    const signature=[row.level,...activeLandmarks(record,row.day)].join(':');
    const include=previous!==signature||i%sample===0||i===history.length-1;
    previous=signature;
    return include?[i]:[];
  })
}
