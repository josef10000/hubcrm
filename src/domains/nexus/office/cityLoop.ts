import {newPlaces,streetKeys} from './outside45';
export const avenues=[...streetKeys,'garden','terrace','pool','sport',...newPlaces] as const;
export const circumference=avenues.length*500;
export function midpoint(key:string){
  return 250+500*Math.max(0,avenues.findIndex(k=>k===key));
}
export function nearestCopy(x:number,from:number){
  return x+Math.round((from-x)/circumference)*circumference;
}

export function loop60(level:number){
  const route:string[]=[...avenues,...Array.from({length:level},(_,i)=>'district60-'+i)];
  const width=route.length*500;
  return {
    route,width,
    middle:(key:string)=>250+500*Math.max(0,route.indexOf(key)),
    nearest:(x:number,from:number)=>x+Math.round((from-x)/width)*width,
  };
}
