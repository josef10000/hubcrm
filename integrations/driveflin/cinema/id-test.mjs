
import assert from "node:assert/strict"
if(!process.env.LOCAL_CINEMA_TEST_PASSWORD)throw Error("Local credentials required")
function client(host){
 const origin="http://"+host+":8802"
 let cookie=""
 async function call(op,data,status=200){
 const r=await fetch(origin+"/cinema/"+op,{method:data?"POST":"GET",headers:{Origin:origin,Cookie:cookie,"X-Cinema":"1","Content-Type":"application/json"},body:JSON.stringify(data)})
 const body=await r.json()
 assert.equal(r.status,status,op+" "+(data?.mode||"")+" "+(body.error||r.status))
 cookie=r.headers.get("set-cookie")?.split(";")[0]||cookie
 return body
 }
 return {call,id:(mode,data={},status)=>call("music",{action:"symplesID",mode,...data},status)}
}
const music="127.0.0.1",play="localhost"
const owner=client(music),a=client(music),b=client(play)
await owner.call("login",{password:process.env.LOCAL_CINEMA_TEST_PASSWORD})
const invite=await owner.id("invite",{name:"ID "+Date.now(),play:true,music:true,cap:2})
const {credential}=await a.id("accept",{secret:invite.invite})
await b.id("accept",{secret:invite.invite},403)
await b.id("signin",{secret:credential})
await client(play).id("signin",{secret:credential},409)
for(const c of [a,b]){
 const me=await c.call("me")
 assert.deepEqual(me.profiles.map(x=>x.id),[invite.id])
 await c.call("enter",{profile:"home"},403)
 await c.call("enter",{profile:invite.id})
 await c.id("members",{},403)
 if(c===b)await c.call("manage",undefined,403)
}
await a.call("music",{action:"karaoke300",profile:invite.id,changes:{preferences:{avatar:"⭐"}}})
assert.equal((await a.call("music",{action:"karaoke300",profile:invite.id})).preferences.avatar,"⭐")
assert(!(await owner.call("me")).profiles.some(x=>x.id===invite.id))
await owner.id("disable",{id:invite.id})
for(const c of [a,b])await c.call("me",undefined,401)
await b.id("signin",{secret:credential},403)
const solo=await owner.id("invite",{name:"Som "+Date.now(),music:true})
await b.id("accept",{secret:solo.invite},403)
await a.id("accept",{secret:solo.invite})
await owner.id("disable",{id:solo.id})
console.log("OK single-use invites, two apps, limited scope, device limit, role isolation, profile data, revocation")
