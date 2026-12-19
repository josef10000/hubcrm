import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import WebSocket from 'ws';
import {cityStore} from '../city.mjs';
import {createGateway} from '../gateway.mjs';
import {readConfig} from '../config.mjs';

async function setup(t) {
  const dataDir=await mkdtemp(join(tmpdir(),'city70-'));
  t.after(()=>rm(dataDir,{force:true,recursive:true}));
  const env={HUB_DATA_DIR:dataDir,HUB_ORG_ID:'org1',HUB_URL:'https://hub.local',
    HUB_CITY_TOKEN:'b'.repeat(40),HUB_GATEWAY_TOKEN:'hubrt_'+'1'.repeat(64)};
  return {...readConfig(env),port:0};
}
test('city observations are durable, paginated, atomic and organization scoped',async t=>{
  const config=await setup(t);
  const db=cityStore(config);
  const snapshot={day:new Date().toISOString().slice(0,10),products:16,sales:2,goals:1,level:2};
  const events=Array.from({length:100},(_,i)=>({id:'order-'+i,kind:'sale',customerEmail:'not retained'}));
  db.record({snapshot,events});
  assert.equal(db.record({snapshot,events}).changed,0);
  assert.throws(()=>db.record({events:[{id:'next',kind:'sale'},{id:'bad',kind:'instruction'}]}));
  assert.throws(()=>db.record({snapshot:{...snapshot,day:'2025-02-30'}}));
  assert.throws(()=>db.record({events:[{id:'bad',kind:'construction',stage:8,productId:'offer:test'}]}));
  assert.equal(db.read(0).more,false);
  db.record({snapshot:{...snapshot,level:1,goals:0,products:3},events:[{id:'next',kind:'construction',stage:5,productId:'offer:test'}]});
  db.close();
  const reopened=cityStore(config);
  const first=reopened.read(0);
  assert.equal(first.more,true);
  assert.equal(first.events.length,100);
  assert.ok(!JSON.stringify(first).includes('customerEmail'));
  assert.deepEqual(first.days,[{...snapshot,products:3}]);
  assert.deepEqual(reopened.read(first.cursor).events.map(e=>e.id),['next']);
  reopened.close();
  const isolated=cityStore({...config,orgId:'org2'});
  assert.equal(isolated.read(0).events.length,0);
  isolated.close();
});

test('paired gateway denies wrong scope and sends read-only ticketed WS updates', {timeout:10000}, async t=>{
  const config=await setup(t);
  const gateway=createGateway(config,{hub:async op=>op==='runtime-config'?{contractVersion:'1',agents:[],connections:[],policy:{paused:true}}:{},
    probeHermes:async()=>({status:'unavailable'})});
  await gateway.start();
  t.after(()=>gateway.stop());
  const host='127.0.0.1:'+gateway.server.address().port;
  const headers={Authorization:'Bearer '+config.cityToken};
  const route='http://'+host+'/city';
  const endpoint=route+'?orgId=org1';
  const socket=ticket=>new WebSocket('ws://'+host+'/city?orgId=org1&after=0',['city.v1','ticket.'+ticket],{origin:config.hubUrl});
  assert.equal((await fetch(endpoint)).status,401);
  assert.equal((await fetch(route+'?orgId=other',{headers})).status,403);
  assert.equal((await fetch(endpoint+'&after=-1',{headers})).status,400);
  const {ticket}=await (await fetch(route+'/ticket?orgId=org1',{headers,method:'POST'})).json();
  const ws=socket(ticket);
  const [frame]=await once(ws,'message');
  assert.equal(JSON.parse(frame).cursor,0);
  assert.equal(ws.protocol,'city.v1');
  const [error]=await once(socket(ticket),'error');
  assert.match(error.message,/403/);
  const update=once(ws,'message');
  const body=JSON.stringify({events:[{id:'trial',kind:'mission_start',agentId:'ops'}]});
  assert.equal((await fetch(endpoint,{headers,method:'POST',body})).status,200);
  assert.equal(JSON.parse((await update)[0]).events[0].agentId,'ops');
  ws.send(body);
  assert.equal((await once(ws,'close'))[0],1008);
  const page=await (await fetch(endpoint+'&after=1',{headers})).json();
  assert.equal(page.cursor,1);
  assert.equal(page.events.length,0);
});

test('a paired gateway observes the city without an open browser or a model',async t=>{
  const config=await setup(t);
  const day=new Date().toISOString().slice(0,10);
  const snapshot={day,products:20,level:2,goals:0,sales:4};
  const calls=[];
  const gateway=createGateway(config,{
    hub:async op=>op==='runtime-config'?{contractVersion:'1',agents:[],connections:[],policy:{paused:false}}:{},
    probeHermes:async()=>({status:'unavailable'}),
    fetch:async(url,init)=>{
      calls.push([url.searchParams.get('op'),JSON.parse(init.body).orgId]);
      return Response.json(snapshot);
    },
  });
  await gateway.start();
  t.after(()=>gateway.stop());
  const headers={Authorization:'Bearer '+config.cityToken};
  const result=await fetch('http://127.0.0.1:'+gateway.server.address().port+'/city?orgId=org1',{headers});
  assert.deepEqual(calls,[['worker-city-observe','org1']]);
  assert.deepEqual((await result.json()).days,[snapshot]);
});
