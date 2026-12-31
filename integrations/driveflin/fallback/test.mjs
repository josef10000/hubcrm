import assert from 'node:assert/strict'
import bridge from './access.mjs'
import fs from 'node:fs'
import vm from 'node:vm'
for(const [file,key,app,target] of [['music/app.js','playOrigin153','music','filmes'],['cinema/studio.js','musicOrigin153','filmes','music']]){
 const script=fs.readFileSync(new URL('../'+file,import.meta.url),'utf8').split('\n').find(x=>x.startsWith('const '+key))
 for(const domain of [x=>'https://hubsymples-'+x+'.vercel.app',x=>'https://'+x+'.hubsymples.com.br']){
  assert.equal(vm.runInNewContext(script+';'+key,{location:{origin:domain(app)}}),domain(target))
 }
}
let calls=0
const env={SERVICE:{fetch(url,init){calls++;assert.equal(url,'https://filmes.hubsymples.com.br/cinema/manage?summary=1');assert.equal(init.headers.get('cookie'),'__Host-play=fake');assert.equal(init.headers.get('authorization'),null);return new Response('{}')}}}
const url='https://example.invalid/central/cinema/manage?summary=1'
await bridge.fetch(new Request(url,{headers:{cookie:'session=test; __Host-play=fake',authorization:'Bearer fake'}}),env)
assert.equal((await bridge.fetch(new Request(url,{method:'POST',headers:{origin:'https://example.com','X-Cinema':'1'}}),env)).status,403)
assert.equal(calls,1)
console.log('PASS origins and cookie isolation')
for(const [app,file,status] of [['filmes','audio930.js',200],['filmes','audio930-license.txt',200],['music','audio930.js',404],['filmes','audio930-other.js',404]]){
 const r=await bridge.fetch(new Request('https://example.test/'+app+'/'+file),{SERVICE:{fetch:async()=>new Response('ok')}})
 assert.equal(r.status,status)
}
for(const n of [180,192,512,1024]){
 for(const app of ['filmes','music','central']){
  for(const method of ['GET','HEAD','POST']){
   const r=await bridge.fetch(new Request('https://example.test/'+app+'/play'+n+'.png',{method}),{SERVICE:{fetch:async()=>new Response('ok')}})
   assert.equal(r.status,app==='filmes'&&method!=='POST'&&n!==1024?200:404)
  }
 }
}
