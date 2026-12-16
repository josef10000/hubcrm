import type { Intelligence } from './intelligence';
export type Closing = Pick<Intelligence,'metrics'|'readAt'|'partial'> & {traffic:boolean};
export type ArchiveResponse = {snapshot:DayArchive|null; closing:Closing|null};
export type ArchiveRow = { id:string; name:string; state:string; detail:string };
export type DayArchive = {
  version:1; day:string; at:number;
  groups:{label:string; rows:ArchiveRow[]; partial:boolean; unavailable:boolean}[];
};
