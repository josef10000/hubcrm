export function encode(value){
 if(value===undefined)throw new Error('undefined is not supported');
 if(typeof value==='number'&&!Number.isFinite(value))return {$hub:'number',value:String(value)};
 if(value?.constructor?.name==='Timestamp')return {$hub:'timestamp',seconds:value.seconds,nanoseconds:value.nanoseconds};
 if(value?.constructor?.name==='GeoPoint')return {$hub:'geopoint',latitude:value.latitude,longitude:value.longitude};
 if(value?.constructor?.name==='DocumentReference')return {$hub:'reference',path:value.path};
 if(Buffer.isBuffer(value)||value instanceof Uint8Array)return {$hub:'bytes',value:Buffer.from(value).toString('base64')};
 if(value instanceof Date)return {$hub:'date',value:value.toISOString()};
 if(Array.isArray(value))return value.map(encode);
 // Objects are wrapped so a literal $hub field cannot collide with typed metadata.
 if(value&&typeof value==='object')return {$hub:'map',fields:Object.fromEntries(Object.entries(value).map(([k,v])=>[k,encode(v)]))};
 return value;
}
