export type CityProduct60={
  id:string;name:string;kind:'physical'|'digital'|'saas'|'blog'|'affiliate'|'course';
  active:boolean;sales?:number;revenue?:number;visits?:number;campaign?:boolean;cover?:string;
};
export type CityData60={
  products:CityProduct60[];traffic?:number;received?:number;shipped?:number;campaigns?:number;sales?:number;period:string;
};
export type CityVisual60={
  level:number;signs:string[][];campaign?:string;crowd:number;
  events:Partial<Record<'sale'|'received'|'shipped'|'launch'|'record'|'goal',number>>;
};
