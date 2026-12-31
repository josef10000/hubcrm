export default {async fetch(req,env){
 const url=new URL(req.url),match=url.pathname.match(/^\/(music|filmes|central)(\/.*)?$/)
 if(!match)return new Response(null,{status:404})
 const app=match[1],path=match[2]||'/',host='https://'+(app==='central'?'filmes':app)+'.hubsymples.com.br',publicOrigin='https://hubsymples-'+app+'.vercel.app'
 if(app==='central'&&!/^\/cinema\/(login|exit|me|manage|music|sync|done|profile|edit|remove|revoke|correct|family|style|lookup|city|images|art|batch6)$/.test(path))return new Response(null,{status:404})
 const musicAsset=app==='music'&&req.method==='GET'&&['/vinyl4000.js','/music-room4000.js'].includes(path)
 const playAsset=app==='filmes'&&['GET','HEAD'].includes(req.method)&&['/audio930.js','/audio930-license.txt','/play180.png','/play192.png','/play512.png'].includes(path)
 if(!['GET','POST','HEAD'].includes(req.method)||(!musicAsset&&!playAsset&&!/^\/cinema\/[a-zA-Z0-9_-]+$/.test(path)&&!/^\/(?:ativar|gestao|play(?:-sw|-qr|-world)?\.(?:svg|js|json|webmanifest)|music(?:-sw|180|192|512|1024)?\.(?:webmanifest|js|css|png)|icon.svg|tags.js|acoustic-worker.js|rusty_chromaprint_wasm_bg.js|chromaprint\.wasm|batch54|batch54\.js|task54|hub-media\/health)?$/.test(path)))return new Response(null,{status:404})
 const headers=new Headers(req.headers),origin=headers.get('Origin')
 if(req.method==='POST'&&(![publicOrigin,url.origin,...(app==="central"?["https://hubcrm.hubsymples.com.br"]:[])].includes(origin)||headers.get('X-Cinema')!=='1'||headers.get('Sec-Fetch-Site')==='cross-site'))return new Response(null,{status:403})
 if(origin===publicOrigin||origin===url.origin||app==='central'&&origin==='https://hubcrm.hubsymples.com.br')headers.set('Origin',host)
 if(app==='central'){
  const token=(headers.get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith('__Host-play='))
  headers.delete('cookie');if(token)headers.set('cookie',token)
  headers.delete('authorization')
 }
 headers.delete('host')
 const res=await env.SERVICE.fetch(host+path+url.search,{method:req.method==='HEAD'?'GET':req.method,headers,body:req.method==='POST'?req.body:null,redirect:'manual'})
 const out=new Headers(res.headers)
 out.delete('access-control-allow-origin')
 out.delete('access-control-allow-credentials')
 if(path==='/hub-media/health'&&origin==='https://hubsymples-central.vercel.app')out.set('access-control-allow-origin',origin)
 if(path.startsWith('/cinema/'))out.set('Cache-Control','private,no-store')
 if(req.method==='HEAD')return new Response(null,{status:res.status,headers:out})
 return new Response(res.body,{status:res.status,headers:out})
}}
