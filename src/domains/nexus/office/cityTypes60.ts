export type CityProduct60={observed38?:number;stage38?:number;brand?:string;brandColor?:string;
  id:string;name:string;kind:'physical'|'digital'|'saas'|'blog'|'affiliate'|'course';
  active:boolean;lowStock?:boolean;sales?:number;revenue?:number;visits?:number;checkouts?:number;campaign?:boolean;cover?:string;
};
export type CityData60={
  connected?:boolean;products:CityProduct60[];traffic?:number;received?:number;shipped?:number;campaigns?:number;sales?:number;period:string;
};
export type CityVisual60={
  offset?:number;integrationFailed?:boolean;
  plots?:Array<Array<{name?:string;stage:number;visits?:number;checkouts?:number;sales?:number}>>;
  level:number;signs:string[][];campaign?:string;crowd:number;
  events:Partial<Record<'sale'|'received'|'shipped'|'launch'|'record'|'goal',number>>;
};
