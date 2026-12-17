import {newPlaces,streetKeys} from './outside45';
export const avenues=[...streetKeys,'garden','terrace','pool','sport',...newPlaces] as const;
export const circumference=avenues.length*500;
export function midpoint(key:string){
  return 250+500*Math.max(0,avenues.findIndex(k=>k===key));
}
export function nearestCopy(x:number,from:number){
  return x+Math.round((from-x)/circumference)*circumference;
}
