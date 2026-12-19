import {afterEach,it,expect,vi} from 'vitest';
import {cityConnected,cityTicket,publishCity} from './cityBridge70';
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
function setup(){
  vi.stubEnv('HUB_CITY_URL','https://city.example.test');
  vi.stubEnv('HUB_CITY_TOKEN','A'.repeat(42));
  vi.stubEnv('HUB_ORG_ID','owner');
  const request=vi.fn().mockResolvedValue({ok:true,json:async()=>({ticket:'b'.repeat(64)})});
  vi.stubGlobal('fetch',request);
  return request;
}
it('keeps the token server side and never sends to another organization or over HTTP',async()=>{
  const request=setup();
  expect(await cityTicket('other')).toEqual({enabled:false});
  expect(request).not.toHaveBeenCalled();
  expect(await cityTicket('owner')).toEqual({enabled:true,url:'wss://city.example.test/city',ticket:'b'.repeat(64)});
  vi.stubEnv('HUB_CITY_URL','http://city.example.test');
  expect(cityConnected('owner')).toBe(false);
});
it('shares counts without the product catalog or sale amounts and survives disconnection',async()=>{
  const request=setup();
  await publishCity('owner',{products:[{name:'sample',id:'offer:x',kind:'digital',active:true,revenue:99}],period:'2027-07-01',sales:1});
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({snapshot:{products:1,day:'2027-07-01',sales:1,goals:0,level:0}});
  request.mockRejectedValueOnce(new Error('offline'));
  expect(await cityTicket('owner')).toEqual({enabled:true});
});
