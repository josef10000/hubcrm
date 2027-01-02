import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('client.js',import.meta.url),'utf8')
const guard=src.slice(src.indexOf('  let last32=0,retryTimer'),src.indexOf('  const oldCleanup=cleanup',src.indexOf('  let last32=0,retryTimer')))
function player(){
 const video=Object.assign(new EventTarget(),{isConnected:true,readyState:1,seeking:true,paused:false})
 const calls=[],timers=new Map()
 Function('video','navigator','reconnect32','setTimeout','clearTimeout',guard)(
  video,{onLine:true},t=>calls.push(t),(fn,ms)=>{assert(ms>0);timers.set(fn,fn);return fn},id=>timers.delete(id))
 return {video,calls,emit:name=>video.dispatchEvent(new Event(name)),seek:t=>{video.currentTime=t;video.dispatchEvent(new Event('seeking'))},tick:()=>{for(const fn of timers.values()){timers.delete(fn);fn()}}}
}
const a=player()
a.seek(3);a.seek(150);a.seek(0);a.tick()
assert.deepEqual(a.calls,[0])
a.seek(0);a.tick()
assert.deepEqual(a.calls,[0])
Object.assign(a.video,{readyState:4,seeking:false});a.emit('playing')
Object.assign(a.video,{readyState:1,seeking:true});a.seek(90);a.tick()
assert.deepEqual(a.calls,[0,90])
for(const state of [{paused:true},{isConnected:false},{ended:true},{error:{}},{readyState:4,seeking:false},{currentTime:25}]){
 const b=player()
 b.seek(10);Object.assign(b.video,state);b.tick()
 assert.deepEqual(b.calls,[])
}
console.log('Seek recovery OK')
