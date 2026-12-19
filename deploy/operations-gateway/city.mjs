import { DatabaseSync } from 'node:sqlite';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { join } from 'node:path';
import { WebSocketServer } from 'ws';
import { safeId, safeLog } from './config.mjs';

const kinds = new Set(['mission_start','mission_done','mission_error','sale','launch','goal','received','shipped','record','construction']);
const dayMs = 86400000;
const count = n => Number.isSafeInteger(n) && n >= 0;
const identifier = id => typeof id === 'string' && /^[A-Za-z0-9:_-]{1,160}$/.test(id);
function requireValue(valid) {
  if (!valid) throw new TypeError('INVALID_CITY_PAYLOAD');
}
function normalize(input) {
  requireValue(input && !Array.isArray(input));
  const { events = [], snapshot } = input;
  const now = Date.now();
  requireValue(Array.isArray(events) && events.length <= 100 && (events.length || snapshot));
  if (snapshot) {
    const { day, products, sales, level, goals } = snapshot;
    const date = Date.parse(day + 'T00:00:00Z');
    requireValue(typeof day === 'string' && Number.isFinite(date) && new Date(date).toISOString().slice(0,10) === day &&
      date <= now && date >= now - 1096 * dayMs && count(products) && count(goals) &&
      (sales === undefined || count(sales)) && count(level) && level <= 6);
  }
  return {snapshot, events:events.map(({id,kind,at=now,agentId,productId,stage})=>{
    requireValue(identifier(id) && kinds.has(kind) && count(at) && at >= now - 1096 * dayMs && at <= now + 60000);
    requireValue(agentId === undefined || safeId(agentId));
    requireValue(productId === undefined || (identifier(productId) && /^(offer|physical|blog):[^:]+$/.test(productId)));
    requireValue(stage === undefined || (count(stage) && stage <= 6));
    if (kind.startsWith('mission_')) requireValue(agentId);
    if (kind === 'construction') requireValue(productId && stage !== undefined);
    return {id,kind,at,agentId,productId,stage};
  })};
}

export function cityStore({dataDir,orgId}) {
  if (!safeId(orgId)) throw new Error('INVALID_ORG');
  // The volume may be reused by another organization after re-pairing.
  const db = new DatabaseSync(join(dataDir, 'city-' + orgId + '.sqlite'));
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT UNIQUE NOT NULL,payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS days(day TEXT PRIMARY KEY,products INTEGER,sales INTEGER,goals INTEGER,level INTEGER);`);
  const insert = db.prepare('INSERT INTO events(id,payload) VALUES(?,?) ON CONFLICT(id) DO NOTHING');
  const upsert = db.prepare(`INSERT INTO days VALUES(?,?,?,?,?)
    ON CONFLICT(day) DO UPDATE SET products=excluded.products,sales=coalesce(excluded.sales,days.sales),
      goals=max(days.goals,excluded.goals),level=max(days.level,excluded.level)
    WHERE days.products<>excluded.products OR days.sales IS NOT coalesce(excluded.sales,days.sales)
      OR days.goals<excluded.goals OR days.level<excluded.level`);
  const prune = db.prepare('DELETE FROM events WHERE seq<(SELECT seq FROM events ORDER BY seq DESC LIMIT 1 OFFSET 49999)');
  const tail = db.prepare('SELECT coalesce(max(seq),0) AS cursor FROM events');
  const page = db.prepare('SELECT seq,payload FROM events WHERE seq>? ORDER BY seq LIMIT 101');
  const recent = db.prepare('SELECT coalesce((SELECT seq FROM events ORDER BY seq DESC LIMIT 1 OFFSET 2000),0) AS cursor');
  const days = db.prepare('SELECT * FROM days ORDER BY day DESC LIMIT 1095');
  function record(input) {
    const {events,snapshot} = normalize(input);
    let changed = 0;
    db.exec('BEGIN IMMEDIATE');
    try {
      if (snapshot) {
        const {day,products,sales,goals,level} = snapshot;
        changed += upsert.run(day,products,sales??null,goals,level).changes;
        db.exec('DELETE FROM days WHERE day<(SELECT day FROM days ORDER BY day DESC LIMIT 1 OFFSET 1094)');
      }
      for (const event of events) changed += insert.run(event.id,JSON.stringify(event)).changes;
      if (events.length && changed && tail.get().cursor > 50000) prune.run();
      db.exec('COMMIT');
    } catch(error) {
      db.exec('ROLLBACK');
      throw error;
    }
    return {cursor:tail.get().cursor,serverTime:Date.now(),changed};
  }
  function read(after,streaming=false) {
    requireValue(count(after));
    let start = after > tail.get().cursor ? 0 : after;
    // The browser retains only the latest 2,000 observations. A cold connection
    // must not download the full gateway archive, nor the days on every page.
    if(streaming && !start)start=recent.get().cursor;
    const entries = page.all(start);
    const events = entries.slice(0,100).map(({seq,payload})=>({seq,...JSON.parse(payload)}));
    const history = streaming&&entries.length>100 ? [] : days.all().reverse().map(row=>({...row,sales:row.sales??undefined}));
    return {orgId,serverTime:Date.now(),cursor:events.at(-1)?.seq??start,more:entries.length>100,events,days:history};
  }
  return {record,read,close:()=>db.close()};
}

const parseCursor = raw => raw === null ? 0 : /^\d{1,16}$/.test(raw) ? Number(raw) : NaN;
export function mountCity(server,config,reply,readJsonBody) {
  const store = cityStore(config);
  const tickets = new Map();
  const sockets = new WebSocketServer({noServer:true,handleProtocols:()=> 'city.v1',maxPayload:1024,perMessageDeflate:false});
  const expected=Buffer.from('Bearer '+config.cityToken);
  function stream(ws) {
    if(ws.readyState!==1 || ws.bufferedAmount>512000) return ws.terminate();
    const data=store.read(ws.cursor,true);
    ws.cursor=data.cursor;
    ws.send(JSON.stringify(data),error=>{
      if(error)ws.terminate();
      else if(data.more && ws.readyState===1)stream(ws);
    });
  }
  function record(input) {
    const result=store.record(input);
    if(result.changed)for(const ws of sockets.clients)stream(ws);
    return result;
  }
  function mission(execution,agentId,kind) {
    // Recording an observation must never block mission delivery on failure.
    try {
      record({events:[{id:execution.id+':'+execution.attempt+':'+kind,kind,agentId}]});
    } catch { safeLog('city_mission_unavailable',{executionId:execution.id}); }
  }
  async function route(req,res,url) {
    const auth=Buffer.from(req.headers.authorization||'');
    if(auth.length!==expected.length||!timingSafeEqual(auth,expected))return reply(res,401,{error:'UNAUTHORIZED'});
    if(url.searchParams.get('orgId')!==config.orgId)return reply(res,403,{error:'FORBIDDEN'});
    if(url.pathname==='/city/ticket'){
      if(req.method!=='POST')return reply(res,405,{error:'POST_ONLY'});
      const now=Date.now();
      for(const [id,until] of tickets)if(until<=now)tickets.delete(id);
      if(tickets.size>=128)return reply(res,429,{error:'TICKET_LIMIT'});
      const ticket=randomBytes(32).toString('hex'),expiresAt=now+45000;
      tickets.set(ticket,expiresAt);
      return reply(res,200,{ticket,expiresAt});
    }
    if(req.method==='GET')return reply(res,200,store.read(parseCursor(url.searchParams.get('after'))));
    if(req.method==='POST')return reply(res,200,record(await readJsonBody(req,65000)));
    return reply(res,405,{error:'INVALID_METHOD'});
  }
  server.on('upgrade',(req,socket,head)=>{
    socket.on('error',()=>socket.destroy());
    try{
      const url=new URL(req.url,'http://localhost');
      const cursor=parseCursor(url.searchParams.get('after'));
      const ticket=/^city\.v1,\s*ticket\.([a-f0-9]{64})$/.exec(req.headers['sec-websocket-protocol']||'')?.[1];
      if(url.pathname!=='/city'||url.searchParams.get('orgId')!==config.orgId||
        req.headers.origin!==config.hubUrl||!(tickets.get(ticket)>Date.now())||!count(cursor)||sockets.clients.size>=32){
        socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;
      }
      tickets.delete(ticket);
      sockets.handleUpgrade(req,socket,head,ws=>{
        ws.cursor=cursor;
        ws.on('error',()=>ws.terminate());
        ws.on('message',()=>ws.close(1008,'Read only'));
        const renew=setTimeout(()=>ws.close(1000,'Renew'),300000);
        const ping=setInterval(()=>ws.ping(),20000);
        ws.on('close',()=>{clearTimeout(renew);clearInterval(ping);});
        stream(ws);
      });
    }catch{socket.destroy();}
  });
  return {route,mission,record,close(){
    for(const ws of sockets.clients)ws.terminate();
    sockets.close();
    tickets.clear();
    store.close();
  }};
}
