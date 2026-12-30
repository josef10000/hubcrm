import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {transformSync} from 'esbuild'
import {randomBytes,createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const source=read('id.txt').split('const hash=(v:string)=>cinemaHash("symples-id-v1:"+v)')[1].split('    if(idAction==="invite")')[0]
const handler=new Function('return (async function(idAction,body,c,device,db,q,hash,clientIp,now,error,isMusic,randomHex,cinemaHash,set){'+transformSync('async function run(){'+source+'}',{loader:'ts'}).code+';return run()})')()
const db=new DatabaseSync(':memory:')
for(const name of ['SymplesID','CinemaDevices','IDDevice','CinemaRate','CinemaPair','PlayTrash','CinemaProfiles']){
 db.exec(read('api.txt').match(new RegExp('CREATE TABLE IF NOT EXISTS '+name+'[^"]+'))[0])
}
const q=(sql,...params)=>{
 const st=db.prepare(sql)
 return {run:()=>({meta:st.run(...params)}),first:k=>{const x=st.get(...params);return k?x?.[k]:x},all:()=>({results:st.all(...params)})}
}
db.batch=ops=>ops.map(op=>op.run())
const hex=n=>randomBytes(n).toString('hex'),hash=x=>createHash('sha256').update(x).digest('hex')
const run=(mode,body,owner=false,music=true)=>handler(mode,body,{json:x=>x},{owner},db,q,hash,()=>'',Date.now(),(error,status=400)=>({error,status}),music,hex,hash,()=>{})
db.exec("INSERT INTO CinemaPair VALUES('123456789A','test',9999999999999,0)")
assert.equal((await run('pending',{})).status,403)
assert.equal((await run('pending',{},true)).pending.length,1)
assert.equal((await run('allowScreen',{code:'12345 6789a'},true)).ok,true)
assert.equal((await run('allowScreen',{code:'123456789A'},true)).status,400)
db.exec("INSERT INTO CinemaPair VALUES('123456789B','test',9999999999999,0)")
assert.equal((await run('denyScreen',{code:'123456789B'},true)).ok,true)
assert.equal((await run('allowScreen',{code:'123456789B'},true)).status,400)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
for(const music of [true,false]){
 const app=music?'music':'play',token=hex(24),user=app+'user',url='https://hubsymples-'+(music?'music':'filmes')+'.vercel.app/'
 q('INSERT INTO SymplesID VALUES(?,?,?,NULL,?,?,3,0)',app,'play,music',hash(token),Date.now()+30000,Date.now()+60000).run()
 const page=await browser.newPage({viewport:{width:music?360:1280,height:800},serviceWorkers:'block'})
 page.setDefaultTimeout(4500)
 const calls=[],errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 let proof,saved
 await page.route('**/*',async r=>{
  const req=r.request(),path=new URL(req.url()).pathname
  if(path==='/')return r.fulfill({contentType:'text/html',body:read(music?'../music/index.html':'index.html')})
  if(path==='/'+app+'.js')return r.fulfill({contentType:'text/javascript',body:process.env.TEST_ASSETS?readFileSync(process.env.TEST_ASSETS+app+'.js','utf8'):read('id.js').replace('export function','function')})
  if(path.startsWith('/cinema/')){
   const body=req.postDataJSON()||{}
   calls.push(body.mode||path)
   if(body.mode==='accept'){
    proof=body.proof
    const result=await run(body.mode,body,false,music)
    return r.fulfill({json:result,status:result.status||200})
   }
   if(body.task==='save')saved=body
   return r.fulfill({json:{ok:true,revision:''}})
  }
  return r.fulfill({body:''})
 })
 await page.goto(url+'#symples-id='+token)
 await page.waitForTimeout(500)
 assert.deepEqual(calls,[])
 assert.deepEqual(errors,[])
 await page.fill('[name=display]','Visitante')
 await page.fill('[name=login]',user)
 await page.fill('dialog input[type=password]','test-only-123456')
 const reloaded=page.waitForEvent('framenavigated',frame=>frame.url()===url)
 await page.click('text=Aceitar convite')
 await reloaded
 assert.equal(saved?.name,'Visitante')
 assert.equal((await run('accept',{secret:token})).status,403)
 assert.equal((await run('signin',{secret:proof,login:user},false,!music)).ok,true)
 assert.equal((await run('signin',{secret:hex(24),login:user})).status,403)
 console.log(app,'OK',calls.slice(0,4));await page.close()
}
}finally{await browser.close()}
