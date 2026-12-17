import {expect,it} from 'vitest';
import {journey,blockOf,blocks} from './cityJourney';
import {shopFor,isShopOpen} from './urbanHours';
import {starterAgents} from './officeModel';
const noon=new Date(2027,5,10,12).getTime();
const agent={...starterAgents[0],status:'idle' as const,walking:false};

it('uses active commercial hours and excludes closed stores',()=>{
  expect(isShopOpen('books',new Date(2027,5,10,21).getTime())).toBe(false);
  expect(shopFor('market',2,new Date(2027,5,10,2).getTime())).toBeUndefined();
  expect(shopFor('plaza',1,noon)).toBe('books');
});
it.each(blocks)('keeps %s accessible and immediately cancels the trip for real work',key=>{
  expect(blockOf('club-'+key+'-test')).toBe(key);
  expect(journey(agent,key,noon,noon)?.x).toBe(250);
  expect(journey({...agent,status:'working'},key,noon,noon+6000)).toBeUndefined();
  expect(journey(agent,key,noon,noon+21000)?.done).toBe(true);
});
it.each(['bike','bus','car'])('travels the avenue by %s before reaching the lake',mode=>{
  const look=['bike','bus','car'].indexOf(mode);
  const a={...agent,look};
  expect(journey(a,'lake',noon,noon+4000)).toMatchObject({mode,riding:true});
  expect(journey(a,'lake',noon,noon+17000)!.x).toBeGreaterThan(1000);
});
