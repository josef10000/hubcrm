import {chromium} from 'playwright'
import assert from 'node:assert/strict'
if(process.env.CINEMA_DISPOSABLE_DB!=='yes'||!process.env.LOCAL_CINEMA_TEST_PASSWORD)throw Error('Use um ambiente de teste isolado.')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
try{
 const p=await browser.newPage()
 await p.goto('http://127.0.0.1:8802/')
 await p.click('[data-a=login]')
 await p.fill('[name=pass]',process.env.LOCAL_CINEMA_TEST_PASSWORD)
 await p.click('form button')
 await p.click('[data-a=choose][data-v=home]')
 await p.waitForSelector('[data-a=flow]')
 await p.click('nav [data-a=all]')
 await p.click("[data-a=manage75]")
 await p.click('[data-a=center51]')
 await p.waitForSelector('#progress51')
 const results=await p.evaluate(async()=>{
  const {id}=tracks.find(t=>!t.manual)
  const payload={id,applied:true,data:{title:'Título de teste',artist:'Teste',confidence:89,source:'Áudio local'}}
  const low=await call('recognition',payload).then(()=>true,()=>false)
  payload.data.confidence=90
  const applied=await call('recognition',payload)
  await call('edit',{id,data:{title:'Edição preservada',artist:'Artista'}})
  const locked=await call('recognition',payload)
  return {low,confidence:applied.confidence,locked:locked.title}
 })
 assert.deepEqual(results,{low:false,confidence:'90',locked:'Edição preservada'})
 console.log('PASS: thresholds and manual lock')
}finally{await browser.close()}
