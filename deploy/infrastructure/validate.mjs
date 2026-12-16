import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { inScope, moduleScope } from '../data-service/scope.mjs';

const natural = n => Number.isSafeInteger(n) && n >= 0;
const string = s => typeof s === 'string' && s.trim().length>0 && !s.includes('\0');
const object = o => o !== null && typeof o === 'object' && !Array.isArray(o);

function validValue(v) {
  if (typeof v==='string') return !v.includes('\0');
  if (typeof v==='number') return Number.isFinite(v);
  if (v===null || typeof v==='boolean') return true;
  if (Array.isArray(v)) return v.every(validValue);
  switch (v.$hub) {
    case 'map': return object(v.fields) && Object.entries(v.fields).every(([k,val]) => string(k) && validValue(val));
    case 'date': return string(v.value) && Number.isFinite(Date.parse(v.value));
    case 'number': return ['Infinity','-Infinity','NaN'].includes(v.value);
    case 'bytes': return typeof v.value==='string' && Buffer.from(v.value,'base64').toString('base64')===v.value;
    case 'reference': return inScope(v.path, null);
    case 'timestamp': return Number.isSafeInteger(v.seconds) && natural(v.nanoseconds) && v.nanoseconds<1e9;
    case 'geopoint': return Number.isFinite(v.latitude) && Math.abs(v.latitude)<=90 &&
      Number.isFinite(v.longitude) && Math.abs(v.longitude)<=180;
    default: return false;
  }
}

function eventKey(row, org) {
  if (row.org_id!==org || ![row.id,row.site_id,row.session_key,row.visitor_key,row.day,row.quota_day].every(string) ||
    ![row.occurred_at,row.received_at,row.daily_limit].every(natural) || !string(row.payload)) return null;
  const payload = JSON.parse(row.payload);
  return string(payload?.productId) && string(payload?.kind) ? row.id : null;
}

export async function checkExport(input, type, org, collection) {
  if (!['firestore','journey_events'].includes(type) || !string(org)) throw Error('Invalid export scope');
  const scope = moduleScope([org, type==='firestore' ? collection : type]);
  const seen = new Set(), hash = createHash('sha256');
  let n = 0;
  for await(const line of input) {
    n++;
    if(!line.trim()) continue;
    try {
      const row = JSON.parse(line);
      const id = type==='journey_events' ? eventKey(row,org) :
        string(row.path) && row.path.length<=1500 && inScope(row.path,scope) &&
        row.data?.$hub==='map' && validValue(row.data) ? row.path : null;
      if(!id || seen.has(id)) throw Error();
      seen.add(id);
      hash.update(line+'\n');
    } catch { throw Error('Invalid, duplicate or out-of-scope record on line '+n); }
  }
  if (!seen.size) throw Error('No records');
  return {type,org,collection,records:seen.size,sha256:hash.digest('hex')};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [type,file,org,collection] = process.argv.slice(2);
  const lines = createInterface({input:createReadStream(file),crlfDelay:Infinity});
  console.log(JSON.stringify(await checkExport(lines,type,org,collection)));
}
