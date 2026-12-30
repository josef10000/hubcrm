const {default:w}=await import(process.env.BRIDGE_WORKER)
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
const db=new DatabaseSync(':memory:'),objects=new Map()
const DB={prepare(sql){return {bind(...args){this.args=args;return this},first(key){const row=db.prepare(sql).get(...this.args||[]);return key?row?.[key]:row},all(){return {results:db.prepare(sql).all(...this.args||[])}},async run(){try{return {meta:db.prepare(sql).run(...this.args||[])}}catch(e){throw e}}}},batch:qs=>Promise.all(qs.map(q=>q.run()))}
const env={ADMIN_PASSWORD:crypto.randomUUID(),DB,ID_ART:{get:k=>({json:()=>JSON.parse(objects.get(k))}),put:(k,v)=>objects.set(k,v),delete:async k=>objects.delete(k)}}
import assert from 'node:assert/strict'
const hash=s=>createHash('sha256').update(s).digest('hex')
const origin=app=>'https://'+app+'.hubsymples.com.br'
async function call(app,op,body,token=''){
 const host=origin(app)
 return w.fetch(new Request(host+'/cinema/'+op,{method:body?'POST':'GET',headers:{Origin:host,'X-Cinema':'1','Content-Type':'application/json',Cookie:'__Host-play='+token},body:JSON.stringify(body)}),env,{waitUntil(){}})
}
assert.equal((await call('music','me')).status,401)
db.prepare("INSERT INTO CinemaDevices VALUES('owner',?,'desktop',1,9999999999999)").run(hash('mock'))
const id=(mode,data={},token='mock',app='music')=>call(app,'music',{action:'symplesID',mode,...data},token)
const read=async r=>{const v=await r.json();assert.equal(r.status,200,v.error);return v}
const a=await read(await id('invite',{name:'Teste',music:true,play:true}))
const proof='a'.repeat(48),login='user-test'
const accepted=await id('accept',{secret:a.invite,proof,login},'')
const {profile}=await read(accepted)
assert.equal(profile,a.id)
const cookie=accepted.headers.get('set-cookie').split(';')[0].split('=')[1]
await read(await call('music','enter',{profile},cookie))
const passport=await read(await call('music','passport',{profile},cookie))
assert.equal(passport.revision,'')
await read(await call('music','passport',{profile,task:'save',name:'Teste2',revision:'',photo:'data:image/jpeg;base64,/9j/AAAA',color:'#ff7964'},cookie))
const signin=await id('signin',{login,secret:proof},'','filmes')
await read(signin)
const c2=signin.headers.get('set-cookie').split(';')[0].split('=')[1]
await read(await call('filmes','enter',{profile},c2))
assert.equal((await read(await call('filmes','passport',{profile},c2))).name,'Teste2')
assert.equal((await read(await call('filmes','passport',{profile},c2))).photo,'data:image/jpeg;base64,/9j/AAAA')
const {code}=await read(await call('filmes','start',{label:'TV'}))
assert.equal((await read(await id('pending'))).pending.length,1)
assert.equal((await id('allowScreen',{code},cookie)).status,403)
await read(await id('allowScreen',{code}))
console.log('PASS')
const purge={id:profile,name:'Teste',permanent:true}
assert.equal((await id('purge',purge,cookie)).status,403)
assert.equal((await id('purge',{...purge,permanent:false})).status,409)
const devices=(await read(await id('accessList'))).devices
assert.equal(devices.length,2)
await read(await id('forgetDevice',{id:devices[0].id,permanent:true}))
assert.equal(db.prepare('SELECT count(*) n FROM IDDevice').get().n,1)
db.prepare("INSERT INTO MusicState VALUES(?, 'likes', '[]')").run(profile)
db.prepare("INSERT INTO Config VALUES(?, 'test')").run("MusicQueue50:"+JSON.stringify([profile,""]))
db.prepare("INSERT INTO CinemaProfiles VALUES('keep','Keep',0)").run()
db.prepare("INSERT INTO MusicState VALUES('keep','likes','[]')").run()
await read(await id('purge',purge))
for(const table of ['IDDevice','SymplesID','IDPassport','CinemaAccess'])assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,0)
assert.equal(db.prepare('SELECT profile FROM MusicState').get().profile,'keep')
assert.equal(db.prepare("SELECT count(*) n FROM Config WHERE Key LIKE 'MusicQueue50:%'").get().n,0)
assert.equal(db.prepare("SELECT count(*) n FROM CinemaProfiles WHERE id=?").get(profile).n,0)
assert.equal(objects.size,0)
assert.equal((await call('music','me',undefined,cookie)).status,401)
assert.equal((await call('filmes','me',undefined,c2)).status,401)
assert.equal((await call('music','me',undefined,'mock')).status,200)
console.log('PASS permanent removal, session cleanup, owner isolation')
