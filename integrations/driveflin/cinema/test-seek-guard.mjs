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
// Repeated unbuffered commands must issue a single final request.
const actions=readFileSync(new URL('cinema6.js',import.meta.url),'utf8')
const timers=new Set()
const {seek,skip}=Function('setTimeout','clearTimeout',actions.slice(actions.indexOf('const seekBurstsFluid'),actions.indexOf('function deck('))+';return {seek:seekFluid,skip:skipFluid}')(
 fn=>{timers.add(fn);return fn},fn=>timers.delete(fn))
const writes=[]
const video={duration:100,isConnected:true,buffered:{length:1,start:()=>0,end:()=>5},get currentTime(){return writes.at(-1)??10},set currentTime(t){writes.push(t)}}
skip(video,10);skip(video,10);skip(video,10)
assert.equal(timers.size,1)
for(const run of timers)run()
timers.clear()
assert.deepEqual(writes,[40])
seek(video,80);seek(video,70);seek(video,3)
assert.equal(timers.size,0)
assert.deepEqual(writes,[40,3])
seek(video,50);video.isConnected=false
for(const run of timers)run()
assert.deepEqual(writes,[40,3])
console.log('Rapid seek coalescing OK')
