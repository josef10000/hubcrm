import {beforeEach, expect, it, vi} from 'vitest';
import {archiveAction, captureDay, dailyArchive} from './dayArchive.js';
import {brDay} from '../../src/shared/intelligence.js';

const docs=vi.hoisted(()=>new Map<string,unknown>());
vi.mock('../_operations/store.js',()=>({
  orgRef:(org:string)=>({collection:(name:string)=>{
    if(name==='operations')return {doc:()=>({collection:(bucket:string)=>({
      doc:(day:string)=>{
        const key=[org,bucket,day].join('/');
        return {
          get:async()=>({exists:docs.has(key),data:()=>docs.get(key)}),
          create:async(value:unknown)=>{if(docs.has(key))throw {code:6};docs.set(key,value);}
        };
      },
      where:()=>({limit:()=>({get:async()=>({docs:[]})})})
    })})};
    return {
      orderBy(){return this;},limit(){return this;},select(){return this;},
      async get(){
        if(name==='ideas') throw new Error('offline');
        return {size:51,docs:Array.from({length:51},(_,i)=>({id:String(i),data:()=>({title:'Registro '+i,active:true,credential:'secret'})}))};
      }
    };
  }})
}));
vi.mock('./intelligenceReport.js',()=>({
  intelligence:async()=>({metrics:{orders:3},readAt:Date.now(),partial:[],daily:[{trafficRecorded:true}],to:brDay(Date.now()-86400000)})
}));
beforeEach(()=>docs.clear());

it('captures once per organization and day with bounded, projected partial records',async()=>{
  const saved=await captureDay('a');
  expect(saved.groups[0].rows).toHaveLength(50);
  expect(saved.groups[0].partial).toBe(true);
  expect(JSON.stringify(saved)).not.toContain('secret');
  expect(saved.groups.find(g=>g.label==='Ideias')?.unavailable).toBe(true);
  expect(await captureDay('a')).toEqual(saved);
  expect(await archiveAction('b','archive-day',{day:saved.day})).toEqual({snapshot:null,closing:null});
  await expect(archiveAction('a','archive-day',{day:'2026-02-31'})).rejects.toMatchObject({status:400});
});
it('stores the previous day separately from the morning snapshot',async()=>{
  await dailyArchive('a');
  await dailyArchive('a');
  expect(docs.size).toBe(2);
  expect(await archiveAction('a','archive-day',{day:brDay(Date.now()-86400000)})).toMatchObject({snapshot:null,closing:{metrics:{orders:3}}});
});
